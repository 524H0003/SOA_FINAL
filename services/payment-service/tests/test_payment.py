"""Payment integration tests against an isolated memory database."""

from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_utils.database import MemoryDatabase

from app.models.payment import Payment
from app.models.payment_status import PaymentStatus

pytestmark = pytest.mark.integration


def test_create_payment_success(client: TestClient, db_session: Session) -> None:
    """Verify test create payment success behavior."""
    payload = {
        "order_id": "order-123",
        "amount": "150000",
        "method": "card",
        "transaction_id": "txn_abc123",
    }
    response = client.post("/api/v1/payments", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["order_id"] == payload["order_id"]
    assert data["amount"] == "150000.00"
    assert data["method"] == "card"
    assert data["status"] == "pending"
    assert data["transaction_id"] == "txn_abc123"
    assert UUID(data["id"]).version == 4
    payment = db_session.get(Payment, data["id"])
    assert payment is not None
    assert payment.created_at is not None
    assert payment.updated_at is not None


def test_create_payment_minimal(client: TestClient, db_session: Session) -> None:
    """Verify test create payment minimal behavior."""
    payload = {
        "order_id": "order-456",
        "amount": "100000",
        "method": "cash",
    }
    response = client.post("/api/v1/payments", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["order_id"] == payload["order_id"]
    assert data["amount"] == "100000.00"
    assert data["method"] == "cash"
    assert data["status"] == "pending"
    assert data["transaction_id"] is None


def test_list_payments(client: TestClient, sample_payment: Payment) -> None:
    """Verify test list payments behavior."""
    response = client.get("/api/v1/payments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    payment_data = next(p for p in data if p["id"] == sample_payment.id)
    assert payment_data["order_id"] == sample_payment.order_id


def test_list_payments_pagination(client: TestClient, sample_payment: Payment) -> None:
    """Verify test list payments pagination behavior."""
    response = client.get("/api/v1/payments?skip=0&limit=10")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_get_payment(client: TestClient, sample_payment: Payment) -> None:
    """Verify test get payment behavior."""
    response = client.get(f"/api/v1/payments/{sample_payment.id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == sample_payment.id
    assert data["order_id"] == sample_payment.order_id
    assert data["amount"] == str(sample_payment.amount)
    assert data["status"] == sample_payment.status.value
    assert data["method"] == sample_payment.method.value


def test_get_payment_not_found(client: TestClient) -> None:
    """Verify test get payment not found behavior."""
    response = client.get("/api/v1/payments/00000000-0000-0000-0000-000000000000")
    assert response.status_code == 404
    assert response.json()["detail"] == "Payment not found"


def test_get_payment_by_order(client: TestClient, sample_payment: Payment) -> None:
    """Verify test get payment by order behavior."""
    response = client.get(f"/api/v1/payments/order/{sample_payment.order_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == sample_payment.id
    assert data["order_id"] == sample_payment.order_id


def test_get_payment_by_order_not_found(client: TestClient) -> None:
    """Verify test get payment by order not found behavior."""
    response = client.get("/api/v1/payments/order/nonexistent-order")
    assert response.status_code == 404
    assert response.json()["detail"] == "Payment not found for this order"


def test_get_payment_by_transaction(client: TestClient, sample_payment: Payment) -> None:
    """Verify test get payment by transaction behavior."""
    response = client.get(f"/api/v1/payments/transaction/{sample_payment.transaction_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == sample_payment.id
    assert data["transaction_id"] == sample_payment.transaction_id


def test_get_payment_by_transaction_not_found(client: TestClient) -> None:
    """Verify test get payment by transaction not found behavior."""
    response = client.get("/api/v1/payments/transaction/nonexistent_txn")
    assert response.status_code == 404
    assert response.json()["detail"] == "Payment not found"


def test_update_payment_status(
    client: TestClient, sample_payment: Payment, db_session: Session
) -> None:
    """Verify test update payment status behavior."""
    payload = {
        "status": "completed",
        "transaction_id": "txn_updated123",
    }
    response = client.put(f"/api/v1/payments/{sample_payment.id}", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "completed"
    assert data["transaction_id"] == "txn_updated123"
    assert data["paid_at"] is not None

    # Verify in database
    db_session.refresh(sample_payment)
    assert sample_payment.status == PaymentStatus.COMPLETED
    assert sample_payment.transaction_id == "txn_updated123"
    assert sample_payment.paid_at is not None


def test_update_payment_status_failed(
    client: TestClient, sample_payment: Payment, db_session: Session
) -> None:
    """Verify test update payment status failed behavior."""
    payload = {
        "status": "failed",
    }
    response = client.put(f"/api/v1/payments/{sample_payment.id}", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "failed"
    assert data["paid_at"] is None

    # Verify in database
    db_session.refresh(sample_payment)
    assert sample_payment.status == PaymentStatus.FAILED
    assert sample_payment.paid_at is None


def test_update_payment_not_found(client: TestClient) -> None:
    """Verify test update payment not found behavior."""
    payload = {
        "status": "completed",
    }
    response = client.put("/api/v1/payments/00000000-0000-0000-0000-000000000000", json=payload)
    assert response.status_code == 404
    assert response.json()["detail"] == "Payment not found"


def test_complete_payment(client: TestClient, sample_payment: Payment, db_session: Session) -> None:
    """Verify test complete payment behavior."""
    response = client.put(
        f"/api/v1/payments/{sample_payment.id}/complete?transaction_id=txn_complete123"
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "completed"
    assert data["transaction_id"] == "txn_complete123"
    assert data["paid_at"] is not None

    # Verify in database
    db_session.refresh(sample_payment)
    assert sample_payment.status == PaymentStatus.COMPLETED
    assert sample_payment.transaction_id == "txn_complete123"
    assert sample_payment.paid_at is not None


def test_complete_payment_without_transaction_id(
    client: TestClient, sample_payment: Payment, db_session: Session
) -> None:
    """Verify test complete payment without transaction id behavior."""
    response = client.put(f"/api/v1/payments/{sample_payment.id}/complete")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "completed"
    assert data["paid_at"] is not None

    # Verify in database
    db_session.refresh(sample_payment)
    assert sample_payment.status == PaymentStatus.COMPLETED
    assert sample_payment.paid_at is not None


def test_complete_payment_not_found(client: TestClient) -> None:
    """Verify test complete payment not found behavior."""
    response = client.put("/api/v1/payments/00000000-0000-0000-0000-000000000000/complete")
    assert response.status_code == 404
    assert response.json()["detail"] == "Payment not found"


def test_delete_payment(
    client: TestClient, sample_payment: Payment, database: MemoryDatabase
) -> None:
    """Verify test delete payment behavior."""
    response = client.delete(f"/api/v1/payments/{sample_payment.id}")
    assert response.status_code == 204

    # Verify deleted from database using a fresh session
    with database.session_factory() as session:
        deleted = session.get(Payment, sample_payment.id)
        assert deleted is None


def test_delete_payment_not_found(client: TestClient) -> None:
    """Verify test delete payment not found behavior."""
    response = client.delete("/api/v1/payments/00000000-0000-0000-0000-000000000000")
    assert response.status_code == 404
    assert response.json()["detail"] == "Payment not found"


def test_payment_methods_enum(client: TestClient, db_session: Session) -> None:
    """Test all payment methods can be created."""
    methods = ["cash", "card", "bank_transfer", "e_wallet"]
    for method in methods:
        payload = {
            "order_id": f"order-{method}",
            "amount": "50000",
            "method": method,
        }
        response = client.post("/api/v1/payments", json=payload)
        assert response.status_code == 201
        data = response.json()
        assert data["method"] == method


def test_payment_status_enum(
    client: TestClient, sample_payment: Payment, db_session: Session
) -> None:
    """Test all payment statuses can be set."""
    statuses = ["pending", "completed", "failed", "refunded"]
    for status in statuses:
        payload = {"status": status}
        response = client.put(f"/api/v1/payments/{sample_payment.id}", json=payload)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == status
        db_session.refresh(sample_payment)
