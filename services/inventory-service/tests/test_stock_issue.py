"""Stock Issue router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_stock_issue(client: TestClient) -> None:
    """Test creating a stock issue."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-ISS-1", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Issue Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    # First create inventory with quantity
    client.post(
        "/inventories/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "quantity": "100.00",
            "reserved_quantity": "0.00",
        },
    )

    response = client.post(
        "/stock-issues/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "reference_type": "order",
            "reference_id": "order-123",
            "quantity_issued": "10.00",
            "unit": "kg",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["reference_type"] == "order"
    assert data["reference_id"] == "order-123"
    assert data["quantity_issued"] == "10.00"
    assert "id" in data


def test_get_stock_issue(client: TestClient) -> None:
    """Test getting a stock issue by ID."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-ISS-2", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Issue Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    create_response = client.post(
        "/stock-issues/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "ISS-002",
            "quantity_issued": "5.00",
            "unit": "kg",
            "reference_type": "order",
            "reference_id": "order-456",
        },
    )
    issue_id = create_response.json()["id"]

    response = client.get(f"/stock-issues/{issue_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == issue_id


def test_get_stock_issue_not_found(client: TestClient) -> None:
    """Test getting a non-existent stock issue."""
    response = client.get("/stock-issues/non-existent-id")
    assert response.status_code == 404


def test_list_stock_issues(client: TestClient) -> None:
    """Test listing stock issues."""
    warehouse_response = client.post(
        "/warehouses/",
        json={"code": "WH-ISS-3", "name": "Test Warehouse", "branch_id": "branch-1"},
    )
    warehouse_id = warehouse_response.json()["id"]

    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Issue Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/inventories/",
        json={"warehouse_id": warehouse_id, "ingredient_id": ingredient_id, "quantity": "100.00"},
    )

    client.post(
        "/stock-issues/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "ISS-003",
            "quantity_issued": "10.00",
            "unit": "kg",
            "reference_type": "order",
            "reference_id": "order-1",
        },
    )
    client.post(
        "/stock-issues/",
        json={
            "warehouse_id": warehouse_id,
            "ingredient_id": ingredient_id,
            "document_number": "ISS-004",
            "quantity_issued": "20.00",
            "unit": "kg",
            "reference_type": "order",
            "reference_id": "order-2",
        },
    )

    response = client.get("/stock-issues/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2
