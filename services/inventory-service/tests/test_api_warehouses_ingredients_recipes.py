"""Integration tests for /health, /metrics, UC-018, UC-019, UC-020, and UC-037."""

from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient


@pytest.mark.integration
def test_health_and_metrics_endpoints(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Verify /health, /metrics, and low-cardinality Prometheus route templates."""
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    wh_id = seeded_inv["warehouse_1_id"]
    resp = client.get(
        f"/api/v1/warehouses/{wh_id}",
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert resp.status_code == 200

    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert wh_id not in metrics.text
    assert "/api/v1/warehouses/{warehouse_id}" in metrics.text


@pytest.mark.integration
def test_uc019_warehouses_default_uniqueness_and_protection(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-019 default warehouse lookup, branch validation, uniqueness, and delete guard."""
    b1 = seeded_inv["branch_1_id"]
    b2 = seeded_inv["branch_2_id"]
    wh1 = seeded_inv["warehouse_1_id"]

    # Default lookup succeeds for branch-1 manager, forbidden for branch-2 manager
    default_resp = client.get(
        "/api/v1/warehouses/default",
        params={"branch_id": b1},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert default_resp.status_code == 200
    assert default_resp.json()["id"] == wh1
    assert (
        client.get(
            "/api/v1/warehouses/default",
            params={"branch_id": b1},
            headers={"Cookie": "access_token=manager_b2"},
        ).status_code
        == 403
    )

    # Duplicate default warehouse for branch-1 -> 409; unknown branch -> 404
    assert (
        client.post(
            "/api/v1/warehouses",
            json={"branch_id": b1, "name": "Second Default", "is_default": True},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/v1/warehouses",
            json={"branch_id": "unknown-branch", "name": "Ghost", "is_default": True},
            headers={"Cookie": "access_token=manager_global"},
        ).status_code
        == 404
    )

    # Create, update, and soft-delete empty warehouse for branch-2
    created = client.post(
        "/api/v1/warehouses",
        json={
            "branch_id": b2,
            "name": "D7 Default",
            "location": "D7",
            "is_default": True,
        },
        headers={"Cookie": "access_token=manager_b2"},
    )
    assert created.status_code == 201
    wh2 = created.json()["id"]

    assert (
        client.patch(
            f"/api/v1/warehouses/{wh2}",
            json={"name": "D7 Main", "storage_type": "DRY"},
            headers={"Cookie": "access_token=manager_b2"},
        ).status_code
        == 200
    )
    # Branch-1 warehouse holds positive stock -> deactivate and delete blocked 409
    assert (
        client.patch(
            f"/api/v1/warehouses/{wh1}",
            json={"is_active": False},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )
    assert (
        client.delete(
            f"/api/v1/warehouses/{wh1}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )
    # Empty branch-2 warehouse deletes cleanly
    assert (
        client.delete(
            f"/api/v1/warehouses/{wh2}",
            headers={"Cookie": "access_token=manager_b2"},
        ).status_code
        == 204
    )
    assert (
        client.get(
            f"/api/v1/warehouses/{wh2}",
            headers={"Cookie": "access_token=manager_b2"},
        ).status_code
        == 404
    )


@pytest.mark.integration
def test_uc018_ingredients_and_uc037_price_history(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-018 expiry rule/CRUD/soft-delete and UC-037 IT_ADMIN price edit + audit."""
    b1 = seeded_inv["branch_1_id"]
    beef_id = seeded_inv["beef_id"]

    # Initial quantity > 0 without primary_expiry_date -> 400
    assert (
        client.post(
            "/api/v1/ingredients",
            json={
                "branch_id": b1,
                "name": "Tofu",
                "unit": "kg",
                "initial_quantity": "5.0",
            },
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 400
    )
    # Duplicate ingredient name -> 409
    assert (
        client.post(
            "/api/v1/ingredients",
            json={"branch_id": b1, "name": "US Beef", "unit": "kg"},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 409
    )

    exp = (date.today() + timedelta(days=10)).isoformat()
    created = client.post(
        "/api/v1/ingredients",
        json={
            "branch_id": b1,
            "name": "Fresh Tofu",
            "category": "VEG",
            "unit": "kg",
            "unit_cost": "45000.0000",
            "min_threshold": "2.0000",
            "initial_quantity": "6.0000",
            "primary_expiry_date": exp,
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert created.status_code == 201
    tofu_id = created.json()["id"]

    assert (
        len(
            client.get(
                "/api/v1/ingredients",
                params={"category": "VEG", "q": "Tofu"},
                headers={"Cookie": "access_token=manager_b1"},
            ).json()
        )
        == 1
    )
    assert (
        client.patch(
            f"/api/v1/ingredients/{tofu_id}",
            json={"min_threshold": "3.0000", "opened_shelf_life_hours": 12},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 200
    )

    # UC-037: MANAGER can read prices, but PATCH price requires INVENTORY_PRICE_WRITE
    assert (
        client.patch(
            f"/api/v1/ingredients/{beef_id}/price",
            json={"unit_cost": "350000.0000"},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 403
    )
    price_upd = client.patch(
        f"/api/v1/ingredients/{beef_id}/price",
        json={"unit_cost": "350000.0000"},
        headers={"Cookie": "access_token=it_admin"},
    )
    assert price_upd.status_code == 200
    assert price_upd.json()["unit_cost"] == "350000.0000"
    assert len(price_upd.json()["history"]) == 1
    assert price_upd.json()["history"][0]["old_unit_cost"] == "300000.0000"

    price_list = client.get(
        "/api/v1/ingredients/prices",
        params={"branch_id": b1},
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert price_list.status_code == 200
    assert len(price_list.json()) == 3

    assert (
        client.delete(
            f"/api/v1/ingredients/{tofu_id}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 204
    )
    assert (
        client.get(
            f"/api/v1/ingredients/{tofu_id}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 404
    )


@pytest.mark.integration
def test_uc020_versioned_recipes_and_validation(
    client: TestClient,
    seeded_inv: dict[str, str],
) -> None:
    """Test UC-020 version bumping, unit validation, and dish verification via RestaurantClient."""
    beef_id = seeded_inv["beef_id"]
    broth_id = seeded_inv["broth_id"]

    # Create v2 for dish-1 -> increments version from 1 to 2 and deactivates v1
    v2 = client.post(
        "/api/v1/recipes",
        json={
            "menu_item_id": "dish-1",
            "items": [
                {"ingredient_id": beef_id, "quantity_per_unit": "250", "unit": "g"},
                {"ingredient_id": broth_id, "quantity_per_unit": "600", "unit": "ml"},
            ],
        },
        headers={"Cookie": "access_token=manager_b1"},
    )
    assert v2.status_code == 201
    assert v2.json()["version"] == 2
    v2_id = v2.json()["id"]

    active = client.get(
        "/api/v1/recipes",
        params={"menu_item_id": "dish-1", "active_only": True},
        headers={"Cookie": "access_token=kds_b1"},
    )
    assert active.status_code == 200
    assert len(active.json()) == 1
    assert active.json()[0]["version"] == 2
    assert (
        client.get(
            f"/api/v1/recipes/{v2_id}", headers={"Cookie": "access_token=kds_b1"}
        ).status_code
        == 200
    )

    # Incompatible unit -> 400; duplicate ingredient -> 400; unknown dish -> 404
    assert (
        client.post(
            "/api/v1/recipes",
            json={
                "menu_item_id": "dish-2",
                "items": [{"ingredient_id": beef_id, "quantity_per_unit": "10", "unit": "ml"}],
            },
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/v1/recipes",
            json={
                "menu_item_id": "dish-2",
                "items": [
                    {"ingredient_id": beef_id, "quantity_per_unit": "100", "unit": "g"},
                    {"ingredient_id": beef_id, "quantity_per_unit": "50", "unit": "g"},
                ],
            },
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 400
    )
    assert (
        client.post(
            "/api/v1/recipes",
            json={
                "menu_item_id": "missing-dish",
                "items": [{"ingredient_id": beef_id, "quantity_per_unit": "100", "unit": "g"}],
            },
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/v1/recipes/{v2_id}",
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 204
    )
