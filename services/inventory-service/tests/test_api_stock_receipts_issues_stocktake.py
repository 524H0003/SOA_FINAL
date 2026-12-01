"""Integration tests for UC-021 receipts, UC-022 issues, UC-023/025 stocktake, UC-025 stock."""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.stock import Stock
from app.models.stocktake import Stocktake


@pytest.mark.integration
def test_uc025_stock_query_and_uc021_idempotent_receipts(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-025 low-stock alert query and UC-021 idempotent inbound receiving."""
    b1 = seeded_inv["branch_1_id"]
    beef_id = seeded_inv["beef_id"]

    # Broth has 10 <= min_threshold 12 -> 1 low-stock alert
    stock_resp = client.get(
        "/api/v1/stock",
        params={"branch_id": b1, "low_stock_only": True},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert stock_resp.status_code == 200
    assert stock_resp.json()["low_stock_count"] == 1
    assert len(stock_resp.json()["items"]) == 1
    assert stock_resp.json()["items"][0]["ingredient_name"] == "Mala Broth Base"

    # UC-021 inbound receipt with Idempotency-Key (adds 5000g = 5kg beef)
    earlier_exp = (date.today() + timedelta(days=5)).isoformat()
    payload = {
        "branch_id": b1,
        "document_no": "REC-001",
        "supplier_ref": "FreshMeats",
        "lines": [
            {
                "ingredient_id": beef_id,
                "lot_no": "LOT-A1",
                "expiry_date": earlier_exp,
                "received_qty": "5000",
                "unit": "g",
            }
        ],
    }
    rec1 = client.post(
        "/api/v1/receipts",
        json=payload,
        headers={"Cookie": "access_token=manager_b1", "Idempotency-Key": "rec-idem-1"},
    )
    assert rec1.status_code == 201
    rec_id = rec1.json()["id"]

    # Retry same Idempotency-Key -> 200 without adding stock twice
    rec2 = client.post(
        "/api/v1/receipts",
        json=payload,
        headers={"Cookie": "access_token=manager_b1", "Idempotency-Key": "rec-idem-1"},
    )
    assert rec2.status_code == 200
    assert rec2.json()["id"] == rec_id

    # Duplicate document_no with new key -> 409
    assert (
        client.post(
            "/api/v1/receipts",
            json=payload,
            headers={"Cookie": "access_token=manager_b1", "Idempotency-Key": "rec-idem-2"},
        ).status_code
        == 409
    )

    after = client.get(
        "/api/v1/stock",
        params={"branch_id": b1, "q": "Beef"},
        headers={"Cookie": "access_token=manager_b1"},
    ).json()
    assert Decimal(after["items"][0]["physical"]) == Decimal("25.0000")
    assert after["items"][0]["primary_expiry_date"] == earlier_exp

    assert (
        len(
            client.get(
                "/api/v1/receipts",
                params={"branch_id": b1},
                headers={"Cookie": "access_token=manager_b1"},
            ).json()
        )
        == 1
    )
    assert (
        client.get(
            f"/api/v1/receipts/{rec_id}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 200
    )
    ledger = client.get(
        "/api/v1/stock/ledger",
        params={"branch_id": b1, "ingredient_id": beef_id},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert ledger.status_code == 200
    assert any(entry["change_type"] == "INBOUND" for entry in ledger.json())


@pytest.mark.integration
def test_uc022_stock_issues_prevent_double_deduction(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-022 operational issue deduction vs already-consumed order hold pick."""
    b1 = seeded_inv["branch_1_id"]
    beef_id = seeded_inv["beef_id"]

    # Operational issue deducts 2 kg
    issue1 = client.post(
        "/api/v1/stock-issues",
        json={
            "branch_id": b1,
            "ingredient_id": beef_id,
            "quantity_issued": "2",
            "unit": "kg",
            "reference_type": "OPERATIONAL",
            "reference_id": "op-1",
            "notes": "Staff meal prep",
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert issue1.status_code == 201
    issue1_id = issue1.json()["id"]

    conf1 = client.post(
        f"/api/v1/stock-issues/{issue1_id}/confirm",
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert conf1.status_code == 200
    assert conf1.json()["deducted_stock"] is True
    # Confirming twice -> 409
    assert (
        client.post(
            f"/api/v1/stock-issues/{issue1_id}/confirm",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )

    # Create & consume a hold for ord-pick-1, then confirm KDS pick -> deducted_stock=False
    hold = client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-pick-1",
            "items": [{"menu_item_id": "dish-1", "quantity": 1}],
        },
    )
    assert hold.status_code == 201
    hold_id = hold.json()["hold_id"]
    assert client.post(f"/api/v1/holds/{hold_id}/consume").status_code == 200

    pick = client.post(
        "/api/v1/stock-issues",
        json={
            "branch_id": b1,
            "ingredient_id": beef_id,
            "quantity_issued": "200",
            "unit": "g",
            "reference_type": "ORDER",
            "reference_id": "ord-pick-1",
        },
        headers={"Cookie": "access_token=kds_b1"},
    )
    assert pick.status_code == 201
    pick_conf = client.post(
        f"/api/v1/stock-issues/{pick.json()['id']}/confirm",
        headers={"Cookie": "access_token=kds_b1"},
    )
    assert pick_conf.status_code == 200
    assert pick_conf.json()["deducted_stock"] is False
    assert (
        len(
            client.get(
                "/api/v1/stock-issues",
                params={"branch_id": b1},
                headers={"Cookie": "access_token=kds_b1"},
            ).json()
        )
        == 2
    )


@pytest.mark.integration
def test_uc023_stocktake_close_and_uc024_version_locked_adjustment(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-023 two-stream end-of-day close and UC-024 version + hold protection."""
    b1 = seeded_inv["branch_1_id"]
    beef_id = seeded_inv["beef_id"]

    # Reserve and consume 1 dish (0.2kg beef, 0.5l broth) for end-of-day settlement
    hold = client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-eod-1",
            "items": [{"menu_item_id": "dish-1", "quantity": 1}],
        },
    ).json()
    assert client.post(f"/api/v1/holds/{hold['hold_id']}/consume").status_code == 200

    st = client.post(
        "/api/v1/stocktakes",
        json={"branch_id": b1, "summary": "Night shift close"},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert st.status_code == 201
    st_id = st.json()["id"]

    counted = client.post(
        f"/api/v1/stocktakes/{st_id}/counts",
        json={
            "counts": [
                {
                    "ingredient_id": beef_id,
                    "counted_quantity": "18.8",
                    "manual_loss_quantity": "1.0",
                }
            ]
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert counted.status_code == 200
    assert counted.json()["discrepancy_count"] == 1

    closed = client.post(
        f"/api/v1/stocktakes/{st_id}/close",
        json={"summary": "Reconciled BOM and manual loss"},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert closed.status_code == 200
    assert closed.json()["status"] == "CLOSED"

    # Physical beef = 20 - 0.2 (consumed hold) - 1.0 (manual loss) = 18.8, reserved = 0
    beef_stock = client.get(
        "/api/v1/stock",
        params={"branch_id": b1, "q": "US Beef"},
        headers={"Cookie": "access_token=manager_b1"},
    ).json()["items"][0]
    assert Decimal(beef_stock["physical"]) == Decimal("18.8000")
    assert Decimal(beef_stock["reserved"]) == Decimal("0.0000")
    current_ver = beef_stock["version"]

    # UC-024: stale expected_version -> 409
    assert (
        client.post(
            "/api/v1/stock-adjustments",
            json={
                "branch_id": b1,
                "stocktake_id": st_id,
                "ingredient_id": beef_id,
                "counted_quantity": "18.0",
                "expected_version": current_ver + 99,
                "approval_ref": "APR-001",
                "reason": "Trimming shrinkage",
            },
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )

    # Hold 2.0kg beef -> adjusting below reserved raises 409 HOLD_CONFLICT
    client.post(
        "/api/v1/holds",
        json={
            "branch_id": b1,
            "order_id": "ord-adj-guard",
            "items": [{"menu_item_id": "dish-1", "quantity": 10}],
        },
    )
    assert (
        client.post(
            "/api/v1/stock-adjustments",
            json={
                "branch_id": b1,
                "stocktake_id": st_id,
                "ingredient_id": beef_id,
                "counted_quantity": "1.0",
                "expected_version": current_ver,
                "approval_ref": "APR-002",
                "reason": "Too low",
            },
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )

    # Valid approved adjustment succeeds
    adj = client.post(
        "/api/v1/stock-adjustments",
        json={
            "branch_id": b1,
            "stocktake_id": st_id,
            "ingredient_id": beef_id,
            "counted_quantity": "18.0",
            "expected_version": current_ver,
            "approval_ref": "APR-003",
            "reason": "Approved count correction",
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert adj.status_code == 201
    assert Decimal(adj.json()["difference"]) == Decimal("-0.8000")
    assert (
        len(
            client.get(
                "/api/v1/stock-adjustments",
                params={"branch_id": b1},
                headers={"Cookie": "access_token=manager_b1"},
            ).json()
        )
        == 1
    )
    assert (
        len(
            client.get(
                "/api/v1/stocktakes",
                params={"branch_id": b1},
                headers={"Cookie": "access_token=manager_b1"},
            ).json()
        )
        == 1
    )


@pytest.mark.integration
def test_uc024_adjustment_rejected_when_stocktake_not_closed(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """UC-024 GAP-003: adjustment must be rejected when referenced stocktake is not CLOSED."""
    b1 = seeded_inv["branch_1_id"]
    beef_id = seeded_inv["beef_id"]

    st = client.post(
        "/api/v1/stocktakes",
        json={"branch_id": b1, "summary": "Open stocktake"},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert st.status_code == 201
    st_id = st.json()["id"]
    assert st.json()["status"] == "OPEN"

    beef_stock = client.get(
        "/api/v1/stock",
        params={"branch_id": b1, "q": "US Beef"},
        headers={"Cookie": "access_token=manager_b1"},
    ).json()["items"][0]
    current_ver = beef_stock["version"]

    resp = client.post(
        "/api/v1/stock-adjustments",
        json={
            "branch_id": b1,
            "stocktake_id": st_id,
            "ingredient_id": beef_id,
            "counted_quantity": "19.0",
            "expected_version": current_ver,
            "approval_ref": "APR-GAP003",
            "reason": "Should be rejected while stocktake is OPEN",
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert resp.status_code == 409
    assert resp.json()["detail"]["code"] == "STOCKTAKE_NOT_CLOSED"


@pytest.mark.integration
def test_stocktake_history_is_read_only_and_empty_snapshots_are_rejected(
    client: TestClient,
    seeded_inv: dict[str, str],
    db_session: Session,
) -> None:
    """Viewing stocktake history does not create sessions or persist empty ones."""
    branch_id = seeded_inv["branch_1_id"]
    headers = {"Cookie": "access_token=manager_b1"}

    before = db_session.query(Stocktake).count()
    history = client.get(
        "/api/v1/stocktakes",
        params={"branch_id": branch_id},
        headers=headers,
    )
    assert history.status_code == 200
    assert history.json() == []
    assert db_session.query(Stocktake).count() == before

    for stock in db_session.query(Stock).all():
        stock.is_deleted = True
    db_session.commit()

    response = client.post(
        "/api/v1/stocktakes",
        json={"branch_id": branch_id, "summary": "Empty snapshot"},
        headers=headers,
    )
    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "STOCKTAKE_EMPTY_SNAPSHOT"
    assert db_session.query(Stocktake).count() == before
