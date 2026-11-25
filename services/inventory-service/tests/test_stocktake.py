"""Stocktake router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_stocktake(client: TestClient) -> None:
    """Test creating a stocktake."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-STK-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Stocktake Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    response = client.post(
        "/stocktakes/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "counted_quantity": "95.00",
            "book_quantity": "100.00",
            "unit": "kg",
            "notes": "Physical count",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["counted_quantity"] == "95.00"
    assert data["notes"] == "Physical count"
    assert "id" in data


def test_get_stocktake(client: TestClient) -> None:
    """Test getting a stocktake by ID."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-STK-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Stocktake Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/stocktakes/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "counted_quantity": "90.00",
            "book_quantity": "100.00",
            "unit": "kg",
        },
    )
    stocktake_id = create_response.json()["id"]

    response = client.get(f"/stocktakes/{stocktake_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == stocktake_id


def test_get_stocktake_not_found(client: TestClient) -> None:
    """Test getting a non-existent stocktake."""
    response = client.get("/stocktakes/non-existent-id")
    assert response.status_code == 404


def test_list_stocktakes(client: TestClient) -> None:
    """Test listing stocktakes."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-STK-3", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Stocktake Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    client.post(
        "/stocktakes/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "counted_quantity": "95.00",
            "book_quantity": "100.00",
            "unit": "kg",
        },
    )
    client.post(
        "/stocktakes/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "counted_quantity": "90.00",
            "book_quantity": "100.00",
            "unit": "kg",
        },
    )

    response = client.get("/stocktakes/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2
