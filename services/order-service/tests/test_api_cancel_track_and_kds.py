"""Integration tests for UC-016 cancel, UC-017 tracking, and UC-018 KDS workflow."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.event_outbox import EventOutbox
from app.models.order import Order
from app.models.order_status import OrderStatus
from tests.mock_peer_state import MockPeerState


@pytest.mark.integration
def test_uc016_payment_lock_cancel_and_compensation_outbox(
    client: TestClient,
    db_session: Session,
    seeded_peers: MockPeerState,
) -> None:
    """Test UC-029 payment lock, UC-016 payment guard, idempotent cancel, and compensation."""
    added = client.post(
        "/api/v1/orders/items",
        json={"menu_item_id": "dish-mala", "quantity": 1},
        headers={"X-Session-Token": "qr_s1"},
    )
    order_id = added.json()["id"]
    quoted = client.post(
        "/api/v1/orders/quote",
        json={"order_id": order_id, "voucher_code": "SAVE20"},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert quoted.status_code == 200

    # Lock order for payment (stale quote version -> 409; matching -> 200 PAYMENT_PENDING)
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/lock-payment", json={"quote_version": 9}
        ).status_code
        == 409
    )
    locked = client.post(f"/api/v1/orders/{order_id}/lock-payment", json={"quote_version": 1})
    assert locked.status_code == 200
    assert locked.json()["status"] == "PAYMENT_PENDING"

    # Blocking payment prevents cancellation -> 409
    seeded_peers.order_payments[order_id] = [
        {"id": "p-1", "order_id": order_id, "status": "RECONCILING"}
    ]
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/cancel",
            json={"reason": "Changed mind"},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )

    # Payment failed + Inventory temporarily unavailable -> cancels & queues compensation outbox
    seeded_peers.order_payments[order_id] = [
        {"id": "p-1", "order_id": order_id, "status": "FAILED"}
    ]
    seeded_peers.fail_inventory_release = True
    cancelled = client.post(
        f"/api/v1/orders/{order_id}/cancel",
        json={"reason": "Retry timeout"},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "CANCELLED"
    assert cancelled.json()["compensation_pending"] is True

    outbox_types = {e.event_type for e in db_session.query(EventOutbox).all()}
    assert {"OrderQuoteLocked", "OrderCancelled", "CompensationReleaseRequested"}.issubset(
        outbox_types
    )

    # Idempotent second cancel returns 200 cleanly
    cancelled_again = client.post(
        f"/api/v1/orders/{order_id}/cancel",
        headers={"X-Session-Token": "qr_s1"},
    )
    assert cancelled_again.status_code == 200
    assert cancelled_again.json()["status"] == "CANCELLED"


@pytest.mark.integration
def test_uc017_tracking_scopes_and_uc018_kds_workflow(
    client: TestClient,
    db_session: Session,
    seeded_peers: MockPeerState,
) -> None:
    """Test UC-017 customer/staff/S2S tracking and UC-018 KDS station filter, ready, serve."""
    # Logged-in customer_1 places a multi-station order on branch-1
    add1 = client.post(
        "/api/v1/orders/items",
        json={"branch_id": "branch-1", "menu_item_id": "dish-mala", "quantity": 1},
        headers={"Cookie": "access_token=customer_1"},
    )
    order_id = add1.json()["id"]
    client.post(
        "/api/v1/orders/items",
        json={"order_id": order_id, "menu_item_id": "dish-tea", "quantity": 1},
        headers={"Cookie": "access_token=customer_1"},
    )

    # customer_2 forbidden; waiter_b2 (wrong branch) forbidden; customer_1 & waiter_b1 allowed
    assert (
        client.get(
            f"/api/v1/orders/{order_id}",
            headers={"Cookie": "access_token=customer_2"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/orders/{order_id}",
            headers={"Cookie": "access_token=waiter_b2"},
        ).status_code
        == 403
    )
    assert (
        len(
            client.get(
                "/api/v1/orders",
                headers={"Cookie": "access_token=customer_1"},
            ).json()
        )
        == 1
    )
    assert (
        len(
            client.get(
                "/api/v1/orders",
                params={"branch_id": "branch-1"},
            ).json()
        )
        == 1
    )

    # Before CONFIRMED, KDS cannot mark line ready -> 409
    assert (
        client.patch(
            f"/api/v1/orders/{order_id}/lines/0/ready",
            json={"is_ready": True},
            headers={"Cookie": "access_token=kds_b1"},
        ).status_code
        == 409
    )

    # Promote order to CONFIRMED (simulating dual PaymentSucceeded + StockConsumed)
    row = db_session.query(Order).filter(Order.id == order_id).first()
    assert row is not None
    row.status = OrderStatus.CONFIRMED
    row.payment_succeeded = True
    row.stock_consumed = True
    db_session.commit()

    # Waiter cannot access KDS queue -> 403; cross-branch kds_b2 -> 403
    assert (
        client.get(
            "/api/v1/orders/kitchen",
            params={"branch_id": "branch-1"},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            "/api/v1/orders/kitchen",
            params={"branch_id": "branch-1"},
            headers={"Cookie": "access_token=kds_b2"},
        ).status_code
        == 403
    )

    # KDS station filtering returns only BAR items for BAR station
    bar_queue = client.get(
        "/api/v1/orders/kitchen",
        params={"branch_id": "branch-1", "station": "BAR"},
        headers={"Cookie": "access_token=kds_b1"},
    )
    assert bar_queue.status_code == 200
    assert len(bar_queue.json()) == 1
    assert len(bar_queue.json()[0]["items"]) == 1
    assert bar_queue.json()[0]["items"][0]["station"] == "BAR"

    # Toggle line 0 ready; out-of-range line -> 404
    ready_resp = client.patch(
        f"/api/v1/orders/{order_id}/lines/0/ready",
        json={"is_ready": True},
        headers={"Cookie": "access_token=kds_b1"},
    )
    assert ready_resp.status_code == 200
    assert ready_resp.json()["items"][0]["is_ready"] is True
    assert (
        client.patch(
            f"/api/v1/orders/{order_id}/lines/99/ready",
            json={"is_ready": True},
            headers={"Cookie": "access_token=kds_b1"},
        ).status_code
        == 404
    )

    # Serve transitions CONFIRMED -> SERVED and emits OrderReady
    served = client.post(
        f"/api/v1/orders/{order_id}/serve",
        headers={"Cookie": "access_token=kds_b1"},
    )
    assert served.status_code == 200
    assert served.json()["status"] == "SERVED"
    assert all(i["is_ready"] for i in served.json()["items"])

    # KDS cannot complete (requires ORDER_CREATE); Waiter completes SERVED -> COMPLETED
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/complete",
            headers={"Cookie": "access_token=kds_b1"},
        ).status_code
        == 403
    )
    completed = client.post(
        f"/api/v1/orders/{order_id}/complete",
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert completed.status_code == 200
    assert completed.json()["status"] == "COMPLETED"

    # Cannot cancel COMPLETED order -> 409
    assert (
        client.post(
            f"/api/v1/orders/{order_id}/cancel",
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 409
    )
