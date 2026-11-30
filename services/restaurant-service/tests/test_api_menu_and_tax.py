"""Integration tests for UC-008 menu item management, role split, and branch tax configs."""

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
def test_uc008_menu_items_role_split_and_version_bump(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Test UC-008 IT_ADMIN full edits vs MANAGER availability toggle and enum validation."""
    item_id = seeded_env["item_id"]
    cat_id = seeded_env["category_id"]

    assert client.get("/api/v1/menu-items", params={"station": "INVALID"}).status_code == 422
    filtered = client.get(
        "/api/v1/menu-items",
        params={
            "category_id": cat_id,
            "station": "HOT_POT",
            "state": "AVAILABLE",
            "is_available": True,
        },
    )
    assert filtered.status_code == 200
    assert len(filtered.json()) == 1
    assert client.get(f"/api/v1/menu-items/{item_id}").status_code == 200
    assert client.get("/api/v1/menu-items/missing").status_code == 404

    assert (
        client.patch(
            f"/api/v1/menu-items/{item_id}",
            json={"price": "999000.00"},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 403
    )
    assert (
        client.patch(
            f"/api/v1/menu-items/{item_id}",
            json={"state": "ARCHIVED"},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 403
    )

    toggled_off = client.patch(
        f"/api/v1/menu-items/{item_id}",
        json={"is_available": False},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert toggled_off.status_code == 200
    assert toggled_off.json()["state"] == "UNAVAILABLE"
    assert toggled_off.json()["is_available"] is False
    assert toggled_off.json()["version"] == 1

    toggled_on = client.patch(
        f"/api/v1/menu-items/{item_id}",
        json={"is_available": True},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert toggled_on.status_code == 200
    assert toggled_on.json()["state"] == "AVAILABLE"

    admin_edit = client.patch(
        f"/api/v1/menu-items/{item_id}",
        json={
            "name": "Sichuan Mala V2",
            "description": "Updated",
            "price": "199000.00",
            "prep_time_minutes": 12,
            "image_key": "menu_items/2026/01/sichuan-mala-v2.jpg",
            "badge": "HOT",
            "recipe_steps": ["Step 1", "Step 2"],
            "modifiers": [
                {"name": "Extra Spicy", "quantity_factor": "1.00", "price_delta": "15000.00"}
            ],
        },
        headers={"Cookie": "access_token=it_admin"},
    )
    assert admin_edit.status_code == 200
    body = admin_edit.json()
    assert body["version"] == 2
    assert body["badge"] == "HOT"
    assert body["image_url"].endswith("menu_items/2026/01/sichuan-mala-v2.jpg")
    assert len(body["modifiers"]) == 1
    assert body["modifiers"][0]["name"] == "Extra Spicy"

    archived = client.patch(
        f"/api/v1/menu-items/{item_id}",
        json={"state": "ARCHIVED"},
        headers={"Cookie": "access_token=it_admin"},
    )
    assert archived.status_code == 200
    assert (
        client.patch(
            f"/api/v1/menu-items/{item_id}",
            json={"state": "AVAILABLE"},
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 409
    )

    assert (
        client.delete(
            f"/api/v1/menu-items/{item_id}",
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 204
    )


@pytest.mark.integration
def test_menu_item_create_errors_and_tax_configs(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Test menu-item category 404 guard and branch tax configuration CRUD."""
    b1_id = seeded_env["branch_1_id"]
    cat_id = seeded_env["category_id"]

    assert (
        client.post(
            "/api/v1/menu-items",
            json={
                "category_id": "missing-cat",
                "name": "Ghost Dish",
                "station": "BAR",
                "price": "50000.00",
            },
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 404
    )
    created = client.post(
        "/api/v1/menu-items",
        json={
            "category_id": cat_id,
            "name": "Iced Plum Tea",
            "station": "BAR",
            "price": "35000.00",
            "prep_time_minutes": 3,
            "image_key": "menu_items/2026/01/iced-plum-tea.webp",
        },
        headers={"Cookie": "access_token=it_admin"},
    )
    assert created.status_code == 201
    assert created.json()["station"] == "BAR"
    assert created.json()["image_url"].endswith("menu_items/2026/01/iced-plum-tea.webp")

    tax_create = client.post(
        "/api/v1/tax-configs",
        json={"branch_id": b1_id, "tax_rate": "0.0800"},
        headers={"Cookie": "access_token=it_admin"},
    )
    assert tax_create.status_code == 201
    assert (
        client.post(
            "/api/v1/tax-configs",
            json={"branch_id": "missing", "tax_rate": "0.0800"},
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 404
    )
    tax_list = client.get("/api/v1/tax-configs", params={"branch_id": b1_id})
    assert tax_list.status_code == 200
    assert len(tax_list.json()) == 1
