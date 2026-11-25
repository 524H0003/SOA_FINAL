"""Order item integration tests against an isolated memory database."""

from decimal import Decimal
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.order_item import OrderItem

pytestmark = pytest.mark.integration


def test_create_order_item_success(client: TestClient, db_session: Session) -> None:
    """Test successful order item creation."""
    # First create an order
    order_payload = {
        "user_id": "user-123",
        "restaurant_id": "restaurant-456",
        "total_amount": "150000",
    }
    order_response = client.post("/api/v1/orders/", json=order_payload)
    order_id = order_response.json()["id"]

    # Create order item
    payload = {
        "menu_item_id": "item-789",
        "quantity": 2,
        "unit_price": "75000",
    }
    response = client.post(f"/api/v1/order-items/?order_id={order_id}", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["order_id"] == order_id
    assert data["menu_item_id"] == payload["menu_item_id"]
    assert data["quantity"] == payload["quantity"]
    assert data["unit_price"] == "75000.00"
    assert data["total_price"] == "150000.00"
    assert UUID(data["id"]).version == 4

    # Verify in database
    item = db_session.get(OrderItem, data["id"])
    assert item is not None
    assert item.order_id == order_id
    assert item.menu_item_id == payload["menu_item_id"]
    assert item.quantity == payload["quantity"]
    assert item.unit_price == Decimal("75000")
    assert item.total_price == Decimal("150000")


def test_create_order_item_invalid_order(client: TestClient) -> None:
    """Test creating order item for non-existent order."""
    payload = {
        "menu_item_id": "item-789",
        "quantity": 2,
        "unit_price": "75000",
    }
    response = client.post("/api/v1/order-items/?order_id=non-existent-order", json=payload)
    assert response.status_code == 404


def test_get_order_item_by_id(client: TestClient, db_session: Session) -> None:
    """Test retrieving an order item by ID."""
    # Create order and item
    order_response = client.post(
        "/api/v1/orders/", json={"user_id": "u1", "restaurant_id": "r1", "total_amount": "100000"}
    )
    order_id = order_response.json()["id"]
    item_response = client.post(
        f"/api/v1/order-items/?order_id={order_id}",
        json={"menu_item_id": "item-1", "quantity": 1, "unit_price": "50000"},
    )
    item_id = item_response.json()["id"]

    # Retrieve the item
    response = client.get(f"/api/v1/order-items/{item_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == item_id
    assert data["order_id"] == order_id
    assert data["menu_item_id"] == "item-1"
    assert data["quantity"] == 1
    assert data["unit_price"] == "50000.00"
    assert data["total_price"] == "50000.00"


@pytest.mark.unit
def test_get_order_item_not_found(client: TestClient) -> None:
    """Test retrieving a non-existent order item."""
    response = client.get("/api/v1/order-items/non-existent-id")
    assert response.status_code == 404


def test_get_all_order_items(client: TestClient, db_session: Session) -> None:
    """Test retrieving all order items."""
    # Create order and multiple items
    order_response = client.post(
        "/api/v1/orders/", json={"user_id": "u1", "restaurant_id": "r1", "total_amount": "100000"}
    )
    order_id = order_response.json()["id"]

    for i in range(3):
        client.post(
            f"/api/v1/order-items/?order_id={order_id}",
            json={"menu_item_id": f"item-{i}", "quantity": i + 1, "unit_price": "50000"},
        )

    response = client.get("/api/v1/order-items/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 3


def test_get_order_items_by_order_id(client: TestClient, db_session: Session) -> None:
    """Test retrieving order items by order ID."""
    # Create two orders
    order1 = client.post(
        "/api/v1/orders/", json={"user_id": "u1", "restaurant_id": "r1", "total_amount": "100000"}
    ).json()
    order2 = client.post(
        "/api/v1/orders/", json={"user_id": "u2", "restaurant_id": "r2", "total_amount": "200000"}
    ).json()

    # Add items to both orders
    client.post(
        f"/api/v1/order-items/?order_id={order1['id']}",
        json={"menu_item_id": "item-1", "quantity": 1, "unit_price": "50000"},
    )
    client.post(
        f"/api/v1/order-items/?order_id={order1['id']}",
        json={"menu_item_id": "item-2", "quantity": 2, "unit_price": "50000"},
    )
    client.post(
        f"/api/v1/order-items/?order_id={order2['id']}",
        json={"menu_item_id": "item-3", "quantity": 1, "unit_price": "50000"},
    )

    response = client.get(f"/api/v1/order-items/order/{order1['id']}")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert all(item["order_id"] == order1["id"] for item in data)


def test_update_order_item(client: TestClient, db_session: Session) -> None:
    """Test updating an order item."""
    # Create order and item
    order_response = client.post(
        "/api/v1/orders/", json={"user_id": "u1", "restaurant_id": "r1", "total_amount": "100000"}
    )
    order_id = order_response.json()["id"]
    item_response = client.post(
        f"/api/v1/order-items/?order_id={order_id}",
        json={"menu_item_id": "item-1", "quantity": 1, "unit_price": "50000"},
    )
    item_id = item_response.json()["id"]

    # Update the item
    response = client.put(
        f"/api/v1/order-items/{item_id}", json={"quantity": 3, "unit_price": "60000"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["quantity"] == 3
    assert data["unit_price"] == "60000.00"
    assert data["total_price"] == "180000.00"

    # Verify in database
    item = db_session.get(OrderItem, item_id)
    assert item is not None
    assert item.quantity == 3
    assert item.unit_price == Decimal("60000")
    assert item.total_price == Decimal("180000")


@pytest.mark.unit
def test_update_order_item_not_found(client: TestClient) -> None:
    """Test updating a non-existent order item."""
    response = client.put("/api/v1/order-items/non-existent-id", json={"quantity": 2})
    assert response.status_code == 404


def test_delete_order_item(client: TestClient, db_session: Session) -> None:
    """Test deleting an order item."""
    # Create order and item
    order_response = client.post(
        "/api/v1/orders/", json={"user_id": "u1", "restaurant_id": "r1", "total_amount": "100000"}
    )
    order_id = order_response.json()["id"]
    item_response = client.post(
        f"/api/v1/order-items/?order_id={order_id}",
        json={"menu_item_id": "item-1", "quantity": 1, "unit_price": "50000"},
    )
    item_id = item_response.json()["id"]

    response = client.delete(f"/api/v1/order-items/{item_id}")
    assert response.status_code == 204

    # Verify deletion
    item = db_session.get(OrderItem, item_id)
    assert item is None


@pytest.mark.unit
def test_delete_order_item_not_found(client: TestClient) -> None:
    """Test deleting a non-existent order item."""
    response = client.delete("/api/v1/order-items/non-existent-id")
    assert response.status_code == 404
