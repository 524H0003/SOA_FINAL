"""Warehouse router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_warehouse(client: TestClient) -> None:
    """Test creating a warehouse."""
    response = client.post(
        "/warehouses/",
        json={
            "code": "WH001",
            "name": "Main Warehouse",
            "branch_id": "branch-123",
            "description": "Central storage facility",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["code"] == "WH001"
    assert data["name"] == "Main Warehouse"
    assert data["branch_id"] == "branch-123"
    assert data["description"] == "Central storage facility"
    assert "id" in data
    assert "created_at" in data
    assert "updated_at" in data


def test_get_warehouse(client: TestClient) -> None:
    """Test getting a warehouse by ID."""
    create_response = client.post(
        "/warehouses/",
        json={
            "code": "WH002",
            "name": "Test Warehouse",
            "branch_id": "branch-456",
            "description": "Test description",
        },
    )
    warehouse_id = create_response.json()["id"]

    response = client.get(f"/warehouses/{warehouse_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == warehouse_id
    assert data["name"] == "Test Warehouse"


def test_get_warehouse_not_found(client: TestClient) -> None:
    """Test getting a non-existent warehouse."""
    response = client.get("/warehouses/non-existent-id")
    assert response.status_code == 404


def test_list_warehouses(client: TestClient) -> None:
    """Test listing warehouses."""
    client.post(
        "/warehouses/",
        json={"code": "WH003", "name": "Warehouse 1", "branch_id": "branch-1"},
    )
    client.post(
        "/warehouses/",
        json={"code": "WH004", "name": "Warehouse 2", "branch_id": "branch-2"},
    )

    response = client.get("/warehouses/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2


def test_update_warehouse(client: TestClient) -> None:
    """Test updating a warehouse."""
    create_response = client.post(
        "/warehouses/",
        json={"code": "WH005", "name": "Original", "branch_id": "branch-1"},
    )
    warehouse_id = create_response.json()["id"]

    response = client.put(
        f"/warehouses/{warehouse_id}",
        json={"name": "Updated", "branch_id": "branch-1", "description": "Updated desc"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated"
    assert data["description"] == "Updated desc"


def test_delete_warehouse(client: TestClient) -> None:
    """Test deleting a warehouse."""
    create_response = client.post(
        "/warehouses/",
        json={"code": "WH006", "name": "To Delete", "branch_id": "branch-1"},
    )
    warehouse_id = create_response.json()["id"]

    response = client.delete(f"/warehouses/{warehouse_id}")
    assert response.status_code == 204

    get_response = client.get(f"/warehouses/{warehouse_id}")
    assert get_response.status_code == 404
