"""Integration tests for UC-044 session settlement + tip pool, UC-032 queries, and helper."""

from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import helper
from app.models.event_outbox import EventOutbox
from app.models.payment_status import PaymentStatus
from app.models.session_settlement import SessionSettlement
from app.models.tip_record import TipRecord
from tests.mock_peer_state import MockPeerState


@pytest.mark.integration
def test_uc044_session_settlement_tip_pool_and_close_session(
    client: TestClient,
    db_session: Session,
    peer_state: MockPeerState,
) -> None:
    """Verify UC-044 consolidated settlement, separated TipRecord, multi-order outbox, close."""
    waiter = {"Cookie": "access_token=tok_waiter"}
    # Settle s1 (ord-1: 200k + ord-2: 150k = 350k food + 35k tip = 385k payable) with close_session
    res = client.post(
        "/api/v1/payments/session-settlement",
        json={
            "session_id": "s1",
            "method": "CASH",
            "tip_amount": "35000.00",
            "close_session": True,
        },
        headers={**waiter, "Idempotency-Key": "settle-s1-key"},
    )
    assert res.status_code == 201
    data = res.json()
    assert Decimal(data["food_total"]) == Decimal("350000.00")
    assert Decimal(data["tip_amount"]) == Decimal("35000.00")
    assert Decimal(data["payable_total"]) == Decimal("385000.00")
    assert set(data["order_ids"]) == {"ord-1", "ord-2"}
    att_id = data["attempt"]["id"]

    # Idempotency replay returns 200 with same settlement
    replay = client.post(
        "/api/v1/payments/session-settlement",
        json={
            "session_id": "s1",
            "method": "CASH",
            "tip_amount": "35000.00",
            "close_session": True,
        },
        headers={**waiter, "Idempotency-Key": "settle-s1-key"},
    )
    assert replay.status_code == 200 and replay.json()["id"] == data["id"]

    # Simulate UC-044 Exception 5b: kitchen incomplete (Restaurant returns 409 on close)
    peer_state.close_session_status = 409
    paid = client.post(
        "/api/v1/payments/cash",
        json={"attempt_id": att_id, "cash_received": "400000.00"},
        headers=waiter,
    )
    assert paid.status_code == 200
    assert paid.json()["status"] == "SUCCEEDED"
    assert paid.json()["session_closed"] is False
    assert paid.json()["warning"] == "kitchen_incomplete_session_kept_open"

    # Both orders received PaymentSucceeded outbox events; TipRecord recorded separately (BR-023)
    succeeded_orders = {
        e.payload["order_id"]
        for e in db_session.query(EventOutbox).filter(EventOutbox.event_type == "PaymentSucceeded")
    }
    assert succeeded_orders == {"ord-1", "ord-2"}
    assert db_session.query(TipRecord).count() == 1

    # Query Tip Pool ledger via GET /api/v1/payments/tips
    tips_resp = client.get("/api/v1/payments/tips?branch_id=b1", headers=waiter)
    assert tips_resp.status_code == 200
    assert Decimal(tips_resp.json()["total_tips"]) == Decimal("35000.00")
    assert tips_resp.json()["count"] == 1

    # UC-032: S2S lookup by ord-2 matches consolidated settlement attempt!
    s2s_txs = client.get("/api/v1/payments/transactions?order_id=ord-2")
    assert s2s_txs.status_code == 200 and len(s2s_txs.json()) == 1
    assert s2s_txs.json()[0]["status"] == "SUCCEEDED"

    # Anonymous unfiltered /transactions -> 401; QR session /transactions -> 200
    assert client.get("/api/v1/payments/transactions").status_code == 401
    qr_txs = client.get("/api/v1/payments/transactions", headers={"X-Session-Token": "qr_s1"})
    assert qr_txs.status_code == 200 and len(qr_txs.json()) == 1


@pytest.mark.integration
def test_uc044_zero_tip_close_success_gateways_and_helper(
    client: TestClient,
    db_session: Session,
    peer_state: MockPeerState,
) -> None:
    """Verify tip_amount=0 creates zero TipRecords, close_session=True closes, and CLI helper."""
    waiter = {"Cookie": "access_token=tok_waiter"}
    # Reset orders to quoted & Restaurant close to 200 OK
    peer_state.orders["ord-1"]["status"] = "INVENTORY_RESERVED"
    peer_state.orders.pop("ord-2")
    peer_state.close_session_status = 200

    res = client.post(
        "/api/v1/payments/session-settlement",
        json={"session_id": "s1", "method": "CASH", "tip_amount": "0.00", "close_session": True},
        headers=waiter,
    )
    assert res.status_code == 201
    att_id = res.json()["attempt"]["id"]

    # Another settlement while order is PAYMENT_PENDING -> 409
    assert (
        client.post(
            "/api/v1/payments/session-settlement",
            json={"session_id": "s1", "method": "CASH"},
            headers=waiter,
        ).status_code
        == 409
    )

    paid = client.post(
        "/api/v1/payments/cash",
        json={"attempt_id": att_id, "cash_received": "200000.00"},
        headers=waiter,
    )
    assert paid.status_code == 200
    assert paid.json()["session_closed"] is True
    assert "s1" in peer_state.closed_session_ids
    # tip_amount=0 MUST NOT create any TipRecord (UC-044 AF 1a)
    assert db_session.query(TipRecord).count() == 0

    # Gateway config endpoints
    gw = client.post(
        "/api/v1/payments/gateways",
        json={
            "provider": "momo",
            "payment_method": "E_WALLET",
            "auth_scheme": "HMAC",
            "priority": 20,
        },
        headers=waiter,
    )
    assert gw.status_code == 201
    assert len(client.get("/api/v1/payments/gateways", headers=waiter).json()) >= 2

    # CLI helper idempotency
    assert helper.seed_default_gateways() is True
    assert helper.seed_default_gateways() is False


@pytest.mark.integration
def test_pending_qr_settlement_reuses_same_qr_and_allows_cash_switch(
    client: TestClient,
    db_session: Session,
    peer_state: MockPeerState,
) -> None:
    """Retrying pending QR reuses settlement (200); switching QR -> Cash supersedes QR."""
    waiter = {"Cookie": "access_token=tok_waiter"}
    peer_state.orders["ord-1"]["status"] = "INVENTORY_RESERVED"
    peer_state.orders.pop("ord-2", None)
    peer_state.close_session_status = 200

    first_qr = client.post(
        "/api/v1/payments/session-settlement",
        json={"session_id": "s1", "method": "ONLINE_SEPAY", "tip_amount": "0.00"},
        headers=waiter,
    )
    assert first_qr.status_code == 201
    first_id = first_qr.json()["id"]

    # Second QR call with a fresh request / no Idempotency-Key reuses active QR instead of 409
    retry_qr = client.post(
        "/api/v1/payments/session-settlement",
        json={"session_id": "s1", "method": "ONLINE_SEPAY", "tip_amount": "0.00"},
        headers=waiter,
    )
    assert retry_qr.status_code == 200
    assert retry_qr.json()["id"] == first_id

    # Switching from pending QR to Cash cancels stale QR and creates Cash settlement (201)
    cash_switch = client.post(
        "/api/v1/payments/session-settlement",
        json={"session_id": "s1", "method": "CASH", "tip_amount": "0.00", "close_session": True},
        headers=waiter,
    )
    assert cash_switch.status_code == 201
    cash_id = cash_switch.json()["id"]
    assert cash_id != first_id
    db_session.expire_all()
    cancelled_qr = db_session.get(SessionSettlement, first_id)
    assert cancelled_qr is not None
    assert cancelled_qr.status == PaymentStatus.CANCELLED
    helper.main(["--seed-demo"])
    with pytest.raises(SystemExit) as err:
        helper.main([])
    assert err.value.code == 2
