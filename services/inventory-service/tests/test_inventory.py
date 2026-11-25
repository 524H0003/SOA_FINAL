"""Inventory router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_inventory(client: TestClient) -> None:
    """Test creating an inventory record."""
    # First create warehouse and ingredient
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-INV-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Test Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    response = client.post(
        "/inventories/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity": "100.00",
            "reserved_quantity": "0.00",
            "reorder_level": "10.00",
            "max_stock_level": "500.00",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["warehouse_id"] == warehouse_id
    assert data["ingredient_id"] == ingredient_id
    assert data["quantity"] == "100.00"
    assert data["reserved_quantity"] == "0.00"
    assert "id" in data


def test_get_inventory(client: TestClient) -> None:
    """Test getting an inventory record by ID."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-INV-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Test Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/inventories/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity": "100.00",
            "reserved_quantity": "0.00",
        },
    )
    inventory_id = create_response.json()["id"]

    response = client.get(f"/inventories/{inventory_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == inventory_id


def test_get_inventory_not_found(client: TestClient) -> None:
    """Test getting a non-existent inventory record."""
    response = client.get("/inventories/non-existent-id")
    assert response.status_code == 404


def test_list_inventory(client: TestClient) -> None:
    """Test listing inventory records."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-INV-3", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Test Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    response = client.get("/inventories/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1


def test_update_inventory(client: TestClient) -> None:
    """Test updating an inventory record."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-INV-4", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Test Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )
    inventory_id = create_response.json()["id"]

    response = client.put(
        f"/inventories/{inventory_id}",
        json={"quantity": "200.00", "min_threshold": "20.00"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["quantity"] == "200.00"
    assert data["min_threshold"] == "20.00"


def test_delete_inventory(client: TestClient) -> None:
    """Test deleting an inventory record."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-INV-5", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Test Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )
    inventory_id = create_response.json()["id"]

    response = client.delete(f"/inventories/{inventory_id}")
    assert response.status_code == 204

    get_response = client.get(f"/inventories/{inventory_id}")
    assert get_response.status_code == 404
