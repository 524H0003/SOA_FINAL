"""Inventory Ledger router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_list_inventory_ledger(client: TestClient) -> None:
    """Test listing inventory ledger entries."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-LED-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Ledger Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    # Create a stock receipt to generate ledger entry
    client.post(
        "/stock-receipts/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "REC-LEDGER-001",
            "supplier_name": "Test Supplier",
            "lot_number": "LOT-001",
            "quantity_received": "50.00",
            "unit": "kg",
            "unit_cost": "10000.00",
        },
    )

    response = client.get("/inventory-ledger/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert data[0]["movement_type"] == "receipt"
    assert data[0]["quantity_change"] == "50.00"


def test_list_inventory_ledger_filtered(client: TestClient) -> None:
    """Test listing inventory ledger entries with filters."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-LED-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Ledger Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    client.post(
        "/stock-receipts/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "REC-LEDGER-002",
            "supplier_name": "Test Supplier",
            "lot_number": "LOT-002",
            "quantity_received": "30.00",
            "unit": "kg",
            "unit_cost": "10000.00",
        },
    )

    response = client.get(
        f"/inventory-ledger/?warehouse_id={warehouse_id}&ingredient_id={ingredient_id}"
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert all(e["warehouse_id"] == warehouse_id for e in data)
    assert all(e["ingredient_id"] == ingredient_id for e in data)
