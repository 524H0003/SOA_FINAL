"""Integration tests for UC-026 atomic BOM holds and UC-027 lifecycle & conditional expiry."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.stock_hold import StockHold
from tests.mock_peer_state import MockPeerState


@pytest.mark.integration
def test_uc026_atomic_hold_idempotency_and_rollback(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-026 BOM multiplication, idempotent replay, 422 missing BOM, and 409 rollback."""
    b1 = seeded_inv["branch_1_id"]

    # Missing BOM for dish-2 -> 422
    assert (
        client.post(
            "/api/v1/holds",
            json={
                "branch_id": b1,
                "order_id": "ord-nobom",
                "items": [{"menu_item_id": "dish-2", "quantity": 1}],
            },
        ).status_code
        == 422
    )

    # Atomic rollback: 25 dishes exceed 10l broth -> 409 and beef reserved stays 0
    assert (
        client.post(
            "/api/v1/holds",
            json={
                "branch_id": b1,
                "order_id": "ord-too-big",
                "items": [{"menu_item_id": "dish-1", "quantity": 25}],
            },
        ).status_code
        == 409
    )
    beef_check = client.get(
        "/api/v1/stock",
        params={"branch_id": b1, "q": "US Beef"},
        headers={"Cookie": "access_token=manager_b1"},
    ).json()["items"][0]
    assert Decimal(beef_check["reserved"]) == Decimal("0.0000")

    # Modifier factor 1.5x: 0.6kg beef and 1.5l broth reserved atomically
    body = {
        "branch_id": b1,
        "order_id": "ord-hold-1",
        "quote_version": 2,
        "items": [{"menu_item_id": "dish-1", "quantity": 2, "quantity_factor": "1.5"}],
    }
    h1 = client.post("/api/v1/holds", json=body, headers={"Idempotency-Key": "hold-k1"})
    assert h1.status_code == 201
    hold_id = h1.json()["hold_id"]
    assert len(h1.json()["lines"]) == 2

    # Same key & same payload -> 200 idempotent
    h2 = client.post("/api/v1/holds", json=body, headers={"Idempotency-Key": "hold-k1"})
    assert h2.status_code == 200
    assert h2.json()["hold_id"] == hold_id

    # Same key & different payload -> 409
    body_diff = {**body, "quote_version": 3}
    assert (
        client.post(
            "/api/v1/holds", json=body_diff, headers={"Idempotency-Key": "hold-k1"}
        ).status_code
        == 409
    )

    assert client.get(f"/api/v1/holds/{hold_id}").status_code == 200
    assert len(client.get("/api/v1/holds", params={"order_id": "ord-hold-1"}).json()) == 1


@pytest.mark.integration
def test_uc027_protect_consume_release_and_conditional_expiry(
    client: TestClient,
    db_session: Session,
    seeded_inv: dict[str, str],
    mock_peers: MockPeerState,
) -> None:
    """Test UC-027 protect/consume/release guards and PaymentClient-aware hold expiry."""
    b1 = seeded_inv["branch_1_id"]

    # Hold 1: protect -> consume -> release blocked 409
    h1 = client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-pay-1",
            "quote_version": 1,
            "items": [{"menu_item_id": "dish-1", "quantity": 1}],
        },
    ).json()
    h1_id = h1["hold_id"]

    # Quote mismatch guard -> 409
    assert (
        client.post(
            f"/api/v1/holds/{h1_id}/protect",
            json={"order_id": "ord-pay-1", "quote_version": 99},
        ).status_code
        == 409
    )
    protected = client.post(
        f"/api/v1/holds/{h1_id}/protect",
        json={"order_id": "ord-pay-1", "quote_version": 1},
    )
    assert protected.status_code == 200
    assert protected.json()["status"] == "PAYMENT_PENDING"

    consumed = client.post(
        f"/api/v1/holds/{h1_id}/consume",
        json={"order_id": "ord-pay-1", "quote_version": 1},
    )
    assert consumed.status_code == 200
    assert consumed.json()["status"] == "CONSUMED"

    # Cannot release after consumption -> 409
    assert client.post(f"/api/v1/holds/{h1_id}/release").status_code == 409

    # Hold 2: release restores available stock
    h2 = client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-cancel-2",
            "items": [{"menu_item_id": "dish-1", "quantity": 2}],
        },
    ).json()
    released = client.post(f"/api/v1/holds/{h2['hold_id']}/release")
    assert released.status_code == 200
    assert released.json()["status"] == "RELEASED"

    # Conditional expiry: create Hold 3 (unclear payment) and Hold 4 (no payment)
    h3 = client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-unclear-3",
            "items": [{"menu_item_id": "dish-1", "quantity": 1}],
        },
    ).json()
    h4 = client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-abandoned-4",
            "items": [{"menu_item_id": "dish-1", "quantity": 1}],
        },
    ).json()

    past = datetime.now(UTC) - timedelta(minutes=5)
    for row in db_session.query(StockHold).filter(
        StockHold.hold_group_id.in_([h3["hold_id"], h4["hold_id"]])
    ):
        row.expires_at = past
    db_session.commit()

    mock_peers.order_payments["ord-unclear-3"] = [
        {"id": "p-3", "order_id": "ord-unclear-3", "status": "RECONCILING"}
    ]
    mock_peers.order_payments["ord-abandoned-4"] = []

    exp_resp = client.post("/api/v1/holds/expire")
    assert exp_resp.status_code == 200
    assert exp_resp.json() == {"released_count": 1, "protected_count": 1}

    assert client.get(f"/api/v1/holds/{h3['hold_id']}").json()["status"] == "PAYMENT_PENDING"
    assert client.get(f"/api/v1/holds/{h4['hold_id']}").json()["status"] == "RELEASED"
