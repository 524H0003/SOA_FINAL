"""Stock Adjustment router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_stock_adjustment(client: TestClient) -> None:
    """Test creating a stock adjustment."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-ADJ-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Adjustment Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    response = client.post(
        "/stock-adjustments/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity_before": "100.00",
            "quantity_after": "110.00",
            "adjustment_quantity": "10.00",
            "unit": "kg",
            "reason": "Found extra stock",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["adjustment_quantity"] == "10.00"
    assert data["reason"] == "Found extra stock"
    assert "id" in data


def test_get_stock_adjustment(client: TestClient) -> None:
    """Test getting a stock adjustment by ID."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-ADJ-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Adjustment Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/stock-adjustments/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity_before": "100.00",
            "quantity_after": "95.00",
            "adjustment_quantity": "-5.00",
            "unit": "kg",
            "reason": "Damaged goods",
        },
    )
    adjustment_id = create_response.json()["id"]

    response = client.get(f"/stock-adjustments/{adjustment_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == adjustment_id


def test_get_stock_adjustment_not_found(client: TestClient) -> None:
    """Test getting a non-existent stock adjustment."""
    response = client.get("/stock-adjustments/non-existent-id")
    assert response.status_code == 404


def test_list_stock_adjustments(client: TestClient) -> None:
    """Test listing stock adjustments."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-ADJ-3", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Adjustment Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    client.post(
        "/stock-adjustments/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity_before": "100.00",
            "quantity_after": "110.00",
            "adjustment_quantity": "10.00",
            "unit": "kg",
            "reason": "Reason 1",
        },
    )
    client.post(
        "/stock-adjustments/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity_before": "110.00",
            "quantity_after": "105.00",
            "adjustment_quantity": "-5.00",
            "unit": "kg",
            "reason": "Reason 2",
        },
    )

    response = client.get("/stock-adjustments/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2
