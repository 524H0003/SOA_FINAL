"""SePay QR generation and webhook reconciliation integration tests."""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.payment import Payment
from app.models.payment_status import PaymentStatus

pytestmark = pytest.mark.integration


@pytest.fixture
def sepay_config(monkeypatch: pytest.MonkeyPatch) -> Generator[None, None, None]:
    """Configure deterministic SePay settings for tests."""
    monkeypatch.setattr(settings, "SEPAY_WEBHOOK_API_KEY", "test-secret-key")
    monkeypatch.setattr(settings, "SEPAY_BANK_CODE", "MB")
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NUMBER", "0123456789")
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NAME", "LAU A LA CARTE")
    yield


def test_sepay_qr_and_webhook_flow(
    client: TestClient,
    db_session: Session,
    sepay_config: None,
) -> None:
    """Verify QR creation, webhook confirmation, idempotency, and status polling."""
    qr_resp = client.post(
        "/api/v1/payments/sepay/qr",
        json={"order_id": "ORD-9001", "amount": "250000"},
    )
    assert qr_resp.status_code == 201
    qr_data = qr_resp.json()
    payment_id = qr_data["payment_id"]
    ref_code = qr_data["reference_code"]
    assert ref_code.startswith("LALC")
    assert "https://qr.sepay.vn/img?" in qr_data["qr_url"]
    assert qr_data["status"] == "pending"

    webhook_body = {
        "id": 998877,
        "gateway": "MBBank",
        "transactionDate": "2026-11-28 02:20:00",
        "accountNumber": "0123456789",
        "code": None,
        "content": f"Thanh toan {ref_code} ban B02",
        "transferType": "in",
        "transferAmount": 250000,
        "accumulated": 1250000,
        "subAccount": None,
        "referenceCode": "FT263320001",
        "description": "MBBank transfer",
    }

    bad_auth = client.post(
        "/api/v1/payments/sepay/webhook",
        json=webhook_body,
        headers={"Authorization": "Apikey wrong-key"},
    )
    assert bad_auth.status_code == 401

    ok_resp = client.post(
        "/api/v1/payments/sepay/webhook",
        json=webhook_body,
        headers={"Authorization": "Apikey test-secret-key"},
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["status"] == "completed"
    assert ok_resp.json()["payment_id"] == payment_id

    dup_resp = client.post(
        "/api/v1/payments/sepay/webhook",
        json=webhook_body,
        headers={"Authorization": "Apikey test-secret-key"},
    )
    assert dup_resp.status_code == 200
    assert dup_resp.json()["status"] == "already_processed"

    status_resp = client.get(f"/api/v1/payments/sepay/{payment_id}/status")
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] == "completed"

    db_payment = db_session.get(Payment, payment_id)
    assert db_payment is not None
    assert db_payment.status == PaymentStatus.COMPLETED
    assert db_payment.transaction_id == "sepay:998877"
    assert db_payment.paid_at is not None


def test_sepay_webhook_edge_cases(
    client: TestClient,
    sepay_config: None,
) -> None:
    """Verify underpaid, outgoing, unmatched, and missing status edge cases."""
    qr_resp = client.post(
        "/api/v1/payments/sepay/qr",
        json={"order_id": "ORD-9002", "amount": "500000"},
    )
    assert qr_resp.status_code == 201
    ref_code = qr_resp.json()["reference_code"]
    payment_id = qr_resp.json()["payment_id"]
    headers = {"Authorization": "Apikey test-secret-key"}

    out_resp = client.post(
        "/api/v1/payments/sepay/webhook",
        json={
            "id": 111,
            "gateway": "MBBank",
            "transactionDate": "2026-11-28 02:21:00",
            "accountNumber": "0123456789",
            "content": ref_code,
            "transferType": "out",
            "transferAmount": 500000,
        },
        headers=headers,
    )
    assert out_resp.status_code == 200
    assert out_resp.json()["status"] == "ignored"

    under_resp = client.post(
        "/api/v1/payments/sepay/webhook",
        json={
            "id": 222,
            "gateway": "MBBank",
            "transactionDate": "2026-11-28 02:22:00",
            "accountNumber": "0123456789",
            "content": ref_code,
            "transferType": "in",
            "transferAmount": 100000,
        },
        headers=headers,
    )
    assert under_resp.status_code == 200
    assert under_resp.json()["status"] == "amount_mismatch"

    status_resp = client.get(f"/api/v1/payments/sepay/{payment_id}/status")
    assert status_resp.status_code == 200
    assert status_resp.json()["status"] == "pending"

    not_found_resp = client.get("/api/v1/payments/sepay/non-existent-id/status")
    assert not_found_resp.status_code == 404
