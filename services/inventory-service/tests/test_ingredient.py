"""Ingredient router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_ingredient(client: TestClient) -> None:
    """Test creating an ingredient."""
    response = client.post(
        "/ingredients/",
        json={
            "name": "Tomato",
            "description": "Fresh red tomatoes",
            "unit": "kg",
            "cost_per_unit": "25000.00",
            "supplier_id": "supplier-456",
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Tomato"
    assert data["unit"] == "kg"
    assert data["cost_per_unit"] == "25000.00"
    assert "id" in data


def test_get_ingredient(client: TestClient) -> None:
    """Test getting an ingredient by ID."""
    create_response = client.post(
        "/ingredients/",
        json={"name": "Onion", "unit": "kg", "cost_per_unit": "15000.00"},
    )
    ingredient_id = create_response.json()["id"]

    response = client.get(f"/ingredients/{ingredient_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == ingredient_id
    assert data["name"] == "Onion"


def test_get_ingredient_not_found(client: TestClient) -> None:
    """Test getting a non-existent ingredient."""
    response = client.get("/ingredients/non-existent-id")
    assert response.status_code == 404


def test_list_ingredients(client: TestClient) -> None:
    """Test listing ingredients."""
    client.post(
        "/ingredients/",
        json={"name": "Ingredient 1", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    client.post(
        "/ingredients/",
        json={"name": "Ingredient 2", "unit": "pcs", "cost_per_unit": "5000.00"},
    )

    response = client.get("/ingredients/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2


def test_update_ingredient(client: TestClient) -> None:
    """Test updating an ingredient."""
    create_response = client.post(
        "/ingredients/",
        json={"name": "Original", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = create_response.json()["id"]

    response = client.put(
        f"/ingredients/{ingredient_id}",
        json={"name": "Updated", "unit": "kg", "cost_per_unit": "20000.00"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated"
    assert data["cost_per_unit"] == "20000.00"


def test_delete_ingredient(client: TestClient) -> None:
    """Test deleting an ingredient."""
    create_response = client.post(
        "/ingredients/",
        json={"name": "To Delete", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = create_response.json()["id"]

    response = client.delete(f"/ingredients/{ingredient_id}")
    assert response.status_code == 204

    get_response = client.get(f"/ingredients/{ingredient_id}")
    assert get_response.status_code == 404
