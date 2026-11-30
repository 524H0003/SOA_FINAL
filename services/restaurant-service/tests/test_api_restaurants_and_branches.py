"""Integration tests for /health, /metrics, UC-006 restaurants/public menu, and UC-007 branches."""

import pytest
from fastapi.testclient import TestClient

from tests.mock_service_state import MockServiceState


@pytest.mark.integration
def test_health_and_metrics_endpoints(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Verify /health, /metrics, and low-cardinality route template Prometheus labels."""
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    detail = client.get(f"/api/v1/restaurants/{seeded_env['restaurant_id']}")
    assert detail.status_code == 200

    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert seeded_env["restaurant_id"] not in metrics.text
    assert "/api/v1/restaurants/{restaurant_id}" in metrics.text


@pytest.mark.integration
def test_uc006_public_restaurants_and_branch_menu(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Test UC-006 public restaurant listing, detail, menu retrieval, and closed-branch guard."""
    rest_id = seeded_env["restaurant_id"]
    b1_id = seeded_env["branch_1_id"]

    listed = client.get("/api/v1/restaurants")
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    detail = client.get(f"/api/v1/restaurants/{rest_id}")
    assert detail.status_code == 200
    assert len(detail.json()["branches"]) == 2
    assert detail.json()["image_url"] == (
        "http://localhost/media/insecure/plain/s3://restaurant-media/"
        "restaurants/2026/01/haidilao.jpg"
    )
    assert client.get("/api/v1/restaurants/missing-id").status_code == 404

    menu = client.get(f"/api/v1/restaurants/{rest_id}/menu", params={"branch_id": b1_id})
    assert menu.status_code == 200
    payload = menu.json()
    assert payload["branch_id"] == b1_id
    assert len(payload["categories"]) == 1
    assert len(payload["items"]) == 1
    assert payload["items"][0]["image_url"] == (
        "http://localhost/media/insecure/plain/s3://restaurant-media/"
        "menu_items/2026/01/mala-broth.jpg"
    )
    assert len(payload["items"][0]["modifiers"]) == 1

    patch_resp = client.patch(
        f"/api/v1/branches/{b1_id}",
        json={"is_serving": False},
        headers={"Cookie": "access_token=it_admin"},
    )
    assert patch_resp.status_code == 200
    closed_menu = client.get(f"/api/v1/restaurants/{rest_id}/menu", params={"branch_id": b1_id})
    assert closed_menu.status_code == 400
    assert (
        client.get(f"/api/v1/restaurants/{rest_id}/menu", params={"branch_id": "bad"}).status_code
        == 400
    )
    assert (
        client.get("/api/v1/restaurants/missing/menu", params={"branch_id": b1_id}).status_code
        == 404
    )


@pytest.mark.integration
def test_restaurant_and_category_crud_rbac(
    client: TestClient,
    seeded_env: dict[str, str],
) -> None:
    """Verify MENU_MANAGE RBAC and soft-delete on Restaurant and Category endpoints."""
    assert client.post("/api/v1/restaurants", json={"name": "NoAuth"}).status_code == 401
    assert (
        client.post(
            "/api/v1/restaurants",
            json={"name": "Mgr"},
            headers={"Cookie": "access_token=manager_b1"},
        ).status_code
        == 403
    )

    created = client.post(
        "/api/v1/restaurants",
        json={
            "name": "Second Brand",
            "description": "Hotpot II",
            "image_key": "restaurants/2026/01/second-brand.png",
        },
        headers={"Cookie": "access_token=it_admin"},
    )
    assert created.status_code == 201
    assert created.json()["image_url"].endswith("restaurants/2026/01/second-brand.png")
    new_id = created.json()["id"]

    updated = client.patch(
        f"/api/v1/restaurants/{new_id}",
        json={
            "name": "Second Brand V2",
            "image_key": "restaurants/2026/01/second-brand-v2.png",
            "is_active": False,
        },
        headers={"Cookie": "access_token=it_admin"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Second Brand V2"
    assert updated.json()["image_url"].endswith("restaurants/2026/01/second-brand-v2.png")

    deleted = client.delete(
        f"/api/v1/restaurants/{new_id}",
        headers={"Cookie": "access_token=it_admin"},
    )
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/restaurants/{new_id}").status_code == 404

    cat_create = client.post(
        "/api/v1/categories",
        json={"restaurant_id": seeded_env["restaurant_id"], "name": "Meats", "display_order": 2},
        headers={"Cookie": "access_token=it_admin"},
    )
    assert cat_create.status_code == 201
    cat_id = cat_create.json()["id"]

    cats = client.get(
        "/api/v1/categories",
        params={"restaurant_id": seeded_env["restaurant_id"]},
    )
    assert len(cats.json()) == 2
    assert client.get(f"/api/v1/categories/{cat_id}").status_code == 200
    assert client.get("/api/v1/categories/missing").status_code == 404

    cat_upd = client.patch(
        f"/api/v1/categories/{cat_id}",
        json={"name": "Premium Meats", "display_order": 3},
        headers={"Cookie": "access_token=it_admin"},
    )
    assert cat_upd.status_code == 200
    assert cat_upd.json()["name"] == "Premium Meats"

    assert (
        client.delete(
            f"/api/v1/categories/{cat_id}",
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 204
    )
    assert (
        client.post(
            "/api/v1/categories",
            json={"restaurant_id": "missing", "name": "Bad"},
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 404
    )


@pytest.mark.integration
def test_uc007_branch_lifecycle_and_active_guards(
    client: TestClient,
    seeded_env: dict[str, str],
    mock_peers: MockServiceState,
) -> None:
    """Test UC-007 branch CRUD plus 409 guards for open table sessions and active orders."""
    rest_id = seeded_env["restaurant_id"]
    b1_id = seeded_env["branch_1_id"]
    t1_id = seeded_env["table_1_id"]

    assert len(client.get("/api/v1/branches", params={"restaurant_id": rest_id}).json()) == 2
    assert client.get(f"/api/v1/branches/{b1_id}").status_code == 200
    assert client.get("/api/v1/branches/nonexistent").status_code == 404

    assert (
        client.post(
            "/api/v1/branches",
            json={
                "restaurant_id": "missing",
                "name": "Ghost",
                "address": "Nowhere",
                "phone": "00000000",
            },
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 404
    )

    opened = client.post(
        "/api/v1/table-sessions/open",
        json={"table_id": t1_id, "branch_id": b1_id},
        headers={"Cookie": "access_token=waiter_b1"},
    )
    assert opened.status_code == 201
    session_id = opened.json()["id"]

    assert (
        client.patch(
            f"/api/v1/branches/{b1_id}",
            json={"is_serving": False},
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 409
    )
    assert (
        client.delete(
            f"/api/v1/branches/{b1_id}",
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 409
    )

    assert (
        client.post(
            "/api/v1/table-sessions/close",
            json={"session_id": session_id},
            headers={"Cookie": "access_token=waiter_b1"},
        ).status_code
        == 200
    )
    mock_peers.branch_orders[b1_id] = [{"id": "ord-99", "status": "PREPARING"}]
    assert (
        client.patch(
            f"/api/v1/branches/{b1_id}",
            json={"is_serving": False},
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 409
    )

    mock_peers.branch_orders[b1_id] = [{"id": "ord-99", "status": "COMPLETED"}]
    disabled = client.patch(
        f"/api/v1/branches/{b1_id}",
        json={
            "name": "Branch D1 Closed",
            "address": "New Addr",
            "phone": "02899",
            "is_serving": False,
        },
        headers={"Cookie": "access_token=it_admin"},
    )
    assert disabled.status_code == 200
    assert disabled.json()["is_serving"] is False

    assert (
        client.delete(
            f"/api/v1/branches/{b1_id}",
            headers={"Cookie": "access_token=it_admin"},
        ).status_code
        == 204
    )
    assert client.get(f"/api/v1/branches/{b1_id}").status_code == 404
