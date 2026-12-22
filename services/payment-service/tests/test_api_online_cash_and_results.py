"""Integration tests for UC-028 attempt, UC-029 SePay webhook, UC-030 cash, UC-031 results."""

from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.event_outbox import EventOutbox
from tests.mock_peer_state import MockPeerState


@pytest.mark.integration
def test_uc028_attempt_uc029_sepay_fail_closed_webhook_and_receipt(
    client: TestClient,
    db_session: Session,
    peer_state: MockPeerState,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify /health, /metrics, UC-028 idempotency, hold protection, and UC-029 webhook."""
    assert client.get("/health").status_code == 200
    assert "http_requests_total" in client.get("/metrics").text

    # Anonymous blocked -> 401; Cross-session QR -> 403; Unquoted order -> 409
    assert client.post("/api/v1/payments/attempts", json={"order_id": "ord-1"}).status_code == 401
    assert (
        client.post(
            "/api/v1/payments/attempts",
            json={"order_id": "ord-1"},
            headers={"X-Session-Token": "qr_s2"},
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/payments/attempts",
            json={"order_id": "ord-unquoted"},
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )

    # Create attempt with Idempotency-Key -> protects stock & voucher holds and locks order
    create_resp = client.post(
        "/api/v1/payments/attempts",
        json={"order_id": "ord-1", "method": "ONLINE_SEPAY"},
        headers={"X-Session-Token": "qr_s1", "Idempotency-Key": "pay-ord-1"},
    )
    assert create_resp.status_code == 201
    attempt = create_resp.json()
    attempt_id = attempt["id"]
    ref_code = attempt["reference_code"]
    assert "sh-1" in peer_state.protected_stock_holds
    assert "vh-1" in peer_state.protected_voucher_holds
    assert "ord-1" in peer_state.locked_order_ids

    # Retry with same Idempotency-Key -> 200 same attempt
    replay = client.post(
        "/api/v1/payments/attempts",
        json={"order_id": "ord-1", "method": "ONLINE_SEPAY"},
        headers={"X-Session-Token": "qr_s1", "Idempotency-Key": "pay-ord-1"},
    )
    assert replay.status_code == 200 and replay.json()["id"] == attempt_id

    # UC-029 POST /online generates VietQR from locked server-side amount
    qr_resp = client.post(
        "/api/v1/payments/online",
        json={"attempt_id": attempt_id},
        headers={"X-Session-Token": "qr_s1"},
    )
    assert qr_resp.status_code == 201
    assert ref_code in qr_resp.json()["qr_url"]

    # Receipt before SUCCEEDED -> 409 RECEIPT_NOT_READY
    assert (
        client.get(
            f"/api/v1/payments/transactions/{attempt_id}/receipt",
            headers={"X-Session-Token": "qr_s1"},
        ).status_code
        == 409
    )

    webhook_body = {
        "id": 9001,
        "gateway": "MBBank",
        "transactionDate": "2026-05-10 12:05:00",
        "accountNumber": "0123456789",
        "content": f"Thanh toan {ref_code}",
        "transferType": "in",
        "transferAmount": "200000.00",
    }
    # Fail-closed: missing or wrong Apikey -> 401; blank secret -> 401; wrong accountNumber -> 400
    assert client.post("/api/v1/payments/webhooks/sepay", json=webhook_body).status_code == 401
    monkeypatch.setattr(settings, "SEPAY_WEBHOOK_API_KEY", "")
    assert (
        client.post(
            "/api/v1/payments/webhooks/sepay",
            json=webhook_body,
            headers={"Authorization": "Apikey test_sepay_secret"},
        ).status_code
        == 401
    )
    monkeypatch.setattr(settings, "SEPAY_WEBHOOK_API_KEY", "test_sepay_secret")
    auth_hdr = {"Authorization": "Apikey test_sepay_secret"}
    assert (
        client.post(
            "/api/v1/payments/webhooks/sepay",
            json=dict(webhook_body, accountNumber="0000000000"),
            headers=auth_hdr,
        ).status_code
        == 400
    )

    # Non-in transfer ignored; Underpayment returns amount_mismatch
    ign = client.post(
        "/api/v1/payments/webhooks/sepay",
        json=dict(webhook_body, transferType="out"),
        headers=auth_hdr,
    )
    assert ign.status_code == 200 and ign.json()["status"] == "ignored"
    under = client.post(
        "/api/v1/payments/webhooks/sepay",
        json=dict(webhook_body, id=9002, transferAmount="100000.00"),
        headers=auth_hdr,
    )
    assert under.status_code == 200 and under.json()["status"] == "amount_mismatch"

    # Valid webhook confirms payment, emits outbox, issues receipt, and deduplicates replay
    ok = client.post("/api/v1/payments/webhooks/sepay", json=webhook_body, headers=auth_hdr)
    assert ok.status_code == 200 and ok.json()["status"] == "succeeded"

    dup = client.post("/api/v1/payments/webhooks/sepay", json=webhook_body, headers=auth_hdr)
    assert dup.status_code == 200 and dup.json()["status"] == "already_processed"

    receipt = client.get(
        f"/api/v1/payments/transactions/{attempt_id}/receipt",
        headers={"X-Session-Token": "qr_s1"},
    )
    assert receipt.status_code == 200
    assert receipt.json()["receipt_no"].startswith("RCP-")
    outbox_types = {e.event_type for e in db_session.query(EventOutbox).all()}
    assert {"PaymentEvidenceReceived", "PaymentSucceeded"}.issubset(outbox_types)


@pytest.mark.integration
def test_uc030_cash_confirmation_and_uc031_reconciliation(
    client: TestClient,
    db_session: Session,
    peer_state: MockPeerState,
) -> None:
    """Verify UC-030 cash payment RBAC/amount checks and UC-031 RECONCILING -> FAILED flow."""
    waiter = {"Cookie": "access_token=tok_waiter"}
    cust = {"Cookie": "access_token=tok_customer"}

    # Create CASH attempt for ord-1
    cash_att = client.post(
        "/api/v1/payments/attempts",
        json={"order_id": "ord-1", "method": "CASH"},
        headers=waiter,
    )
    assert cash_att.status_code == 201
    cash_id = cash_att.json()["id"]
    assert cash_att.json()["status"] == "PENDING_CASH"

    # Customer cannot confirm cash -> 403; Insufficient cash -> 400
    assert (
        client.post(
            "/api/v1/payments/cash",
            json={"attempt_id": cash_id, "cash_received": "200000.00"},
            headers=cust,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/payments/cash",
            json={"attempt_id": cash_id, "cash_received": "150000.00"},
            headers=waiter,
        ).status_code
        == 400
    )

    # Waiter confirms sufficient cash -> SUCCEEDED + receipt + change_given
    paid = client.post(
        "/api/v1/payments/cash",
        json={"attempt_id": cash_id, "cash_received": "250000.00"},
        headers=waiter,
    )
    assert paid.status_code == 200
    assert paid.json()["status"] == "SUCCEEDED"
    assert paid.json()["receipt_no"].startswith("RCP-")
    assert Decimal(paid.json()["gateway_response"]["change_given"]) == Decimal("50000.00")

    # UC-031: Create online attempt on ord-2, mark RECONCILING, check history, then mark FAILED
    online_att = client.post(
        "/api/v1/payments/online",
        json={"order_id": "ord-2"},
        headers=waiter,
    )
    assert online_att.status_code == 201
    att2_id = online_att.json()["attempt_id"]

    rec = client.post(
        "/api/v1/payments/results",
        json={
            "attempt_id": att2_id,
            "status": "RECONCILING",
            "verified_by": "reconciliation_job",
            "gateway_response": {"reason": "gateway_timeout"},
        },
        headers=waiter,
    )
    assert rec.status_code == 200 and rec.json()["status"] == "RECONCILING"

    hist = client.get("/api/v1/payments/reconciliation-history?branch_id=b1", headers=waiter)
    assert hist.status_code == 200 and any(a["id"] == att2_id for a in hist.json())

    # Currency mismatch -> 409
    assert (
        client.post(
            "/api/v1/payments/results",
            json={"attempt_id": att2_id, "status": "SUCCEEDED", "currency": "USD"},
            headers=waiter,
        ).status_code
        == 409
    )

    # Reconcile final FAILED -> emits PaymentFailed and idempotently deduplicates replay
    failed = client.post(
        "/api/v1/payments/results",
        json={"attempt_id": att2_id, "status": "FAILED", "gateway_ref": "gw-fail-1"},
        headers=waiter,
    )
    assert failed.status_code == 200 and failed.json()["status"] == "FAILED"
    replay_fail = client.post(
        "/api/v1/payments/results",
        json={"attempt_id": att2_id, "status": "FAILED", "gateway_ref": "gw-fail-1"},
        headers=waiter,
    )
    assert replay_fail.status_code == 200 and replay_fail.json()["already_processed"] is True
    outbox_types = {e.event_type for e in db_session.query(EventOutbox).all()}
    assert {"PaymentReconciliationRequired", "PaymentFailed"}.issubset(outbox_types)
