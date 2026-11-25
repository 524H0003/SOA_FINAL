"""Hold router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_hold(client: TestClient) -> None:
    """Test creating a hold."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-HLD-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Hold Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    response = client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-123",
            "quantity_held": "10.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["order_id"] == "order-123"
    assert data["quantity_held"] == "10.00"
    assert data["status"] == "active"
    assert "id" in data


def test_get_hold(client: TestClient) -> None:
    """Test getting a hold by ID."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-HLD-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Hold Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-456",
            "quantity_held": "5.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )
    hold_id = create_response.json()["id"]

    response = client.get(f"/holds/{hold_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == hold_id


def test_get_hold_not_found(client: TestClient) -> None:
    """Test getting a non-existent hold."""
    response = client.get("/holds/non-existent-id")
    assert response.status_code == 404


def test_list_holds(client: TestClient) -> None:
    """Test listing holds."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-HLD-3", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Hold Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-1",
            "quantity_held": "10.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )
    client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-2",
            "quantity_held": "20.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )

    response = client.get("/holds/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2


def test_confirm_hold(client: TestClient) -> None:
    """Test confirming a hold."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-HLD-4", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Hold Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-confirm",
            "quantity_held": "10.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )
    hold_id = create_response.json()["id"]

    response = client.post(
        f"/holds/{hold_id}/confirm",
        json={"hold_id": hold_id},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "payment_pending"
    assert data["confirmed_at"] is not None


def test_release_hold(client: TestClient) -> None:
    """Test releasing a hold."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-HLD-5", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Hold Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-release",
            "quantity_held": "10.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )
    hold_id = create_response.json()["id"]

    response = client.post(
        f"/holds/{hold_id}/release",
        json={"hold_id": hold_id, "reason": "Order cancelled"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "released"
    assert data["released_at"] is not None
    assert data["notes"] == "Order cancelled"


def test_consume_hold(client: TestClient) -> None:
    """Test consuming a hold."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-HLD-6", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Hold Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/holds/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "order_id": "order-consume",
            "quantity_held": "10.00",
            "unit": "kg",
            "expires_at": "2099-12-31T23:59:59Z",
        },
    )
    hold_id = create_response.json()["id"]

    # First confirm
    client.post(
        f"/holds/{hold_id}/confirm",
        json={"hold_id": hold_id},
    )

    # Then consume
    response = client.post(
        f"/holds/{hold_id}/consume",
        json={"hold_id": hold_id},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "consumed"
    assert data["consumed_at"] is not None
