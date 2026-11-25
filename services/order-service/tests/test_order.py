"""Order integration tests against an isolated memory database."""

from decimal import Decimal
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.order import Order

pytestmark = pytest.mark.integration


def test_create_order_success(client: TestClient, db_session: Session) -> None:
    """Test successful order creation."""
    payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "150000",
        "delivery_address": "123 Main Street",
        "notes": "No onions please",
    }
    response = client.post("/api/v1/orders/", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["user_id"] == payload["user_id"]
    assert data["restaurant_id"] == payload["restaurant_id"]
    assert data["total_amount"] == "150000.00"
    assert data["delivery_address"] == payload["delivery_address"]
    assert data["notes"] == payload["notes"]
    assert data["status"] == "pending"
    assert UUID(data["id"]).version == 4
    assert "created_at" in data
    assert "updated_at" in data

    # Verify in database
    order = db_session.get(Order, data["id"])
    assert order is not None
    assert order.user_id == payload["user_id"]
    assert order.restaurant_id == payload["restaurant_id"]
    assert order.total_amount == Decimal("150000")
    assert order.delivery_address == payload["delivery_address"]
    assert order.notes == payload["notes"]
    assert order.status.value == "pending"


def test_create_order_minimal(client: TestClient, db_session: Session) -> None:
    """Test order creation with only required fields."""
    payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "100000",
    }
    response = client.post("/api/v1/orders/", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["user_id"] == payload["user_id"]
    assert data["restaurant_id"] == payload["restaurant_id"]
    assert data["total_amount"] == "100000.00"
    assert data["delivery_address"] is None
    assert data["notes"] is None
    assert data["status"] == "pending"


def test_get_order_by_id(client: TestClient, db_session: Session) -> None:
    """Test retrieving an order by ID."""
    # Create an order first
    payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "150000",
    }
    create_response = client.post("/api/v1/orders/", json=payload)
    order_id = create_response.json()["id"]

    # Retrieve the order
    response = client.get(f"/api/v1/orders/{order_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == order_id
    assert data["user_id"] == payload["user_id"]
    assert data["restaurant_id"] == payload["restaurant_id"]
    assert data["total_amount"] == "150000.00"


@pytest.mark.unit
def test_get_order_not_found(client: TestClient) -> None:
    """Test retrieving a non-existent order."""
    response = client.get("/api/v1/orders/non-existent-id")
    assert response.status_code == 404


def test_get_all_orders(client: TestClient, db_session: Session) -> None:
    """Test retrieving all orders."""
    # Create multiple orders
    for i in range(3):
        payload = {
            "user_id": f"user-{i}",
            "restaurant_id": f"restaurant-{i}",
            "total_amount": str(100000 * (i + 1)),
        }
        client.post("/api/v1/orders/", json=payload)

    response = client.get("/api/v1/orders/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 3


def test_get_orders_by_user_id(client: TestClient, db_session: Session) -> None:
    """Test retrieving orders by user ID."""
    # Create orders for different users
    client.post(
        "/api/v1/orders/",
        json={"user_id": "user-1", "restaurant_id": "r-1", "total_amount": "100000"},
    )
    client.post(
        "/api/v1/orders/",
        json={"user_id": "user-1", "restaurant_id": "r-2", "total_amount": "200000"},
    )
    client.post(
        "/api/v1/orders/",
        json={"user_id": "user-2", "restaurant_id": "r-3", "total_amount": "300000"},
    )

    response = client.get("/api/v1/orders/user/user-1")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert all(order["user_id"] == "user-1" for order in data)


def test_update_order_status(client: TestClient, db_session: Session) -> None:
    """Test updating order status."""
    # Create an order
    payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "150000",
    }
    create_response = client.post("/api/v1/orders/", json=payload)
    order_id = create_response.json()["id"]

    # Update status
    response = client.put(f"/api/v1/orders/{order_id}/status", json={"status": "confirmed"})
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "confirmed"

    # Verify in database
    order = db_session.get(Order, order_id)
    assert order is not None
    assert order.status.value == "confirmed"


def test_update_order_status_invalid(client: TestClient, db_session: Session) -> None:
    """Test updating order status with invalid value."""
    payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "150000",
    }
    create_response = client.post("/api/v1/orders/", json=payload)
    order_id = create_response.json()["id"]

    response = client.put(f"/api/v1/orders/{order_id}/status", json={"status": "invalid_status"})
    assert response.status_code == 422


@pytest.mark.unit
def test_update_order_not_found(client: TestClient) -> None:
    """Test updating status of non-existent order."""
    response = client.put("/api/v1/orders/non-existent-id/status", json={"status": "confirmed"})
    assert response.status_code == 404


def test_delete_order(client: TestClient, db_session: Session) -> None:
    """Test deleting an order."""
    payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "150000",
    }
    create_response = client.post("/api/v1/orders/", json=payload)
    order_id = create_response.json()["id"]

    response = client.delete(f"/api/v1/orders/{order_id}")
    assert response.status_code == 204

    # Verify deletion
    order = db_session.get(Order, order_id)
    assert order is None


@pytest.mark.unit
def test_delete_order_not_found(client: TestClient) -> None:
    """Test deleting a non-existent order."""
    response = client.delete("/api/v1/orders/non-existent-id")
    assert response.status_code == 404
