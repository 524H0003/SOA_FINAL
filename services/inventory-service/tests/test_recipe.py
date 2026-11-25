"""Recipe router tests for Inventory Service."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def test_create_recipe(client: TestClient) -> None:
    """Test creating a recipe."""
    # First create ingredient
    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Recipe Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    response = client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-123",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "0.5",
            "unit": "kg",
            "is_active": True,
        },
    )
    assert response.status_code == 201
    data = response.json()
    assert data["menu_item_id"] == "menu-123"
    assert data["ingredient_id"] == ingredient_id
    assert data["quantity_per_portion"] == "0.5000"
    assert data["is_active"] is True
    assert "id" in data


def test_get_recipe(client: TestClient) -> None:
    """Test getting a recipe by ID."""
    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Recipe Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-456",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "1.0",
            "unit": "kg",
        },
    )
    recipe_id = create_response.json()["id"]

    response = client.get(f"/recipes/{recipe_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == recipe_id


def test_get_recipe_not_found(client: TestClient) -> None:
    """Test getting a non-existent recipe."""
    response = client.get("/recipes/non-existent-id")
    assert response.status_code == 404


def test_list_recipes(client: TestClient) -> None:
    """Test listing recipes."""
    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Recipe Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-1",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "1.0",
            "unit": "kg",
        },
    )
    client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-2",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "2.0",
            "unit": "kg",
        },
    )

    response = client.get("/recipes/")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2


def test_list_recipes_by_menu_item(client: TestClient) -> None:
    """Test listing recipes by menu item."""
    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Recipe Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-filter",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "1.0",
            "unit": "kg",
        },
    )
    client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-filter",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "2.0",
            "unit": "kg",
        },
    )
    client.post(
        "/recipes/",
        json={
            "menu_item_id": "other-menu",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "3.0",
            "unit": "kg",
        },
    )

    response = client.get("/recipes/?menu_item_id=menu-filter")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 2
    assert all(r["menu_item_id"] == "menu-filter" for r in data)


def test_update_recipe(client: TestClient) -> None:
    """Test updating a recipe."""
    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Recipe Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-1",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "1.0",
            "unit": "kg",
        },
    )
    recipe_id = create_response.json()["id"]

    response = client.put(
        f"/recipes/{recipe_id}",
        json={"quantity_per_portion": "2.0", "is_active": False},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["quantity_per_portion"] == "2.0000"
    assert data["is_active"] is False


def test_delete_recipe(client: TestClient) -> None:
    """Test deleting a recipe."""
    ingredient_response = client.post(
        "/ingredients/",
        json={"name": "Recipe Ingredient", "unit": "kg", "cost_per_unit": "10000.00"},
    )
    ingredient_id = ingredient_response.json()["id"]

    create_response = client.post(
        "/recipes/",
        json={
            "menu_item_id": "menu-1",
            "ingredient_id": ingredient_id,
            "quantity_per_portion": "1.0",
            "unit": "kg",
        },
    )
    recipe_id = create_response.json()["id"]

    response = client.delete(f"/recipes/{recipe_id}")
    assert response.status_code == 204

    get_response = client.get(f"/recipes/{recipe_id}")
    assert get_response.status_code == 404
