"""Stock Receipt router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_stock_receipt(client: TestClient) -> None:
    """Test creating a stock receipt."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-REC-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Receipt Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    response = client.post(
        "/stock-receipts/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "REC-001",
            "supplier_name": "Test Supplier",
            "lot_number": "LOT-001",
            "quantity_received": "100.00",
            "unit": "kg",
            "unit_cost": "10000.00",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["document_number"] == "REC-001"
    assert data["quantity_received"] == "100.00"
    assert "id" in data


def test_get_stock_receipt(client: TestClient) -> None:
    """Test getting a stock receipt by ID."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-REC-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Receipt Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/stock-receipts/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "REC-002",
            "supplier_name": "Test Supplier",
            "lot_number": "LOT-002",
            "quantity_received": "50.00",
            "unit": "kg",
            "unit_cost": "10000.00",
        },
    )
    receipt_id = create_response.json()["id"]

    response = client.get(f"/stock-receipts/{receipt_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == receipt_id


def test_get_stock_receipt_not_found(client: TestClient) -> None:
    """Test getting a non-existent stock receipt."""
    response = client.get("/stock-receipts/non-existent-id")
    assert response.status_code == 404


def test_list_stock_receipts(client: TestClient) -> None:
    """Test listing stock receipts."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-REC-3", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Receipt Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/stock-receipts/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "REC-003",
            "supplier_name": "Supplier A",
            "lot_number": "LOT-003",
            "quantity_received": "10.00",
            "unit": "kg",
            "unit_cost": "10000.00",
        },
    )
    client.post(
        "/stock-receipts/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "REC-004",
            "supplier_name": "Supplier B",
            "lot_number": "LOT-004",
            "quantity_received": "20.00",
            "unit": "kg",
            "unit_cost": "10000.00",
        },
    )

    response = client.get("/stock-receipts/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2
