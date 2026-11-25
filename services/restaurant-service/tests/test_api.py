"""Integration tests for Restaurant Service HTTP endpoints."""

import pytest
from fastapi.testclient import TestClient

pytestmark = pytest.mark.integration


def _create_restaurant(client: TestClient) -> str:
    """Create a restaurant and return its identifier."""
    response = client.post("/api/v1/restaurants/", json={"name": "Test Restaurant"})
    assert response.status_code == 201
    return str(response.json()["id"])


def _create_branch(client: TestClient, restaurant_id: str) -> str:
    """Create a branch and return its identifier."""
    response = client.post(
        "/api/v1/branches/",
        json={"name": "Main Branch", "restaurant_id": restaurant_id},
    )
    assert response.status_code == 201
    return str(response.json()["id"])


def _create_category(client: TestClient, restaurant_id: str) -> str:
    """Create a category and return its identifier."""
    response = client.post(
        "/api/v1/categories/",
        json={"name": "Mains", "restaurant_id": restaurant_id},
    )
    assert response.status_code == 201
    return str(response.json()["id"])


def test_restaurant_crud(client: TestClient) -> None:
    """Verify restaurant create, list, read, update and delete endpoints."""
    restaurant_id = _create_restaurant(client)

    listed = client.get("/api/v1/restaurants/")
    assert listed.status_code == 200
    assert any(item["id"] == restaurant_id for item in listed.json())

    fetched = client.get(f"/api/v1/restaurants/{restaurant_id}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Test Restaurant"

    updated = client.put(
        f"/api/v1/restaurants/{restaurant_id}",
        json={"name": "Renamed Restaurant", "address": "1 Main Street"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Renamed Restaurant"

    deleted = client.delete(f"/api/v1/restaurants/{restaurant_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/restaurants/{restaurant_id}").status_code == 404


def test_restaurant_not_found(client: TestClient) -> None:
    """Verify restaurant endpoints report missing resources."""
    assert client.get("/api/v1/restaurants/missing").status_code == 404
    assert client.put("/api/v1/restaurants/missing", json={"name": "x"}).status_code == 404
    assert client.delete("/api/v1/restaurants/missing").status_code == 404


def test_branch_crud(client: TestClient) -> None:
    """Verify branch create, list, read, update and delete endpoints."""
    restaurant_id = _create_restaurant(client)
    branch_id = _create_branch(client, restaurant_id)

    listed = client.get("/api/v1/branches/", params={"restaurant_id": restaurant_id})
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [branch_id]

    fetched = client.get(f"/api/v1/branches/{branch_id}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Main Branch"

    updated = client.put(
        f"/api/v1/branches/{branch_id}",
        json={"name": "Renamed Branch", "status": "closed"},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "closed"

    deleted = client.delete(f"/api/v1/branches/{branch_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/branches/{branch_id}").status_code == 404


def test_branch_not_found(client: TestClient) -> None:
    """Verify branch endpoints report missing resources."""
    assert client.get("/api/v1/branches/missing").status_code == 404
    assert client.put("/api/v1/branches/missing", json={"name": "x"}).status_code == 404
    assert client.delete("/api/v1/branches/missing").status_code == 404


def test_category_crud(client: TestClient) -> None:
    """Verify category create, list, read, update and delete endpoints."""
    restaurant_id = _create_restaurant(client)
    category_id = _create_category(client, restaurant_id)

    listed = client.get("/api/v1/categories/", params={"restaurant_id": restaurant_id})
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [category_id]

    fetched = client.get(f"/api/v1/categories/{category_id}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Mains"

    updated = client.put(
        f"/api/v1/categories/{category_id}",
        json={"name": "Starters", "description": "Small plates"},
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Starters"

    deleted = client.delete(f"/api/v1/categories/{category_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/categories/{category_id}").status_code == 404


def test_category_not_found(client: TestClient) -> None:
    """Verify category endpoints report missing resources."""
    assert client.get("/api/v1/categories/missing").status_code == 404
    assert client.put("/api/v1/categories/missing", json={"name": "x"}).status_code == 404
    assert client.delete("/api/v1/categories/missing").status_code == 404


def test_menu_item_crud(client: TestClient) -> None:
    """Verify menu item create, list, read, update and delete endpoints."""
    restaurant_id = _create_restaurant(client)
    category_id = _create_category(client, restaurant_id)
    response = client.post(
        "/api/v1/menu-items/",
        json={
            "name": "Pho Bo",
            "sell_price": "85000",
            "cost_price": "45000",
            "category_id": category_id,
        },
    )
    assert response.status_code == 201
    item_id = response.json()["id"]

    listed = client.get("/api/v1/menu-items/", params={"category_id": category_id})
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [item_id]

    fetched = client.get(f"/api/v1/menu-items/{item_id}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Pho Bo"

    updated = client.put(
        f"/api/v1/menu-items/{item_id}",
        json={"name": "Pho Ga", "state": "published"},
    )
    assert updated.status_code == 200
    assert updated.json()["state"] == "published"

    deleted = client.delete(f"/api/v1/menu-items/{item_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/menu-items/{item_id}").status_code == 404


def test_menu_item_not_found(client: TestClient) -> None:
    """Verify menu item endpoints report missing resources."""
    assert client.get("/api/v1/menu-items/missing").status_code == 404
    assert client.put("/api/v1/menu-items/missing", json={"name": "x"}).status_code == 404
    assert client.delete("/api/v1/menu-items/missing").status_code == 404


def test_table_crud(client: TestClient) -> None:
    """Verify table create, list, read, update and delete endpoints."""
    restaurant_id = _create_restaurant(client)
    branch_id = _create_branch(client, restaurant_id)
    response = client.post(
        "/api/v1/tables/",
        json={"number": "T01", "capacity": 4, "branch_id": branch_id},
    )
    assert response.status_code == 201
    table_id = response.json()["id"]

    listed = client.get("/api/v1/tables/", params={"branch_id": branch_id})
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [table_id]

    fetched = client.get(f"/api/v1/tables/{table_id}")
    assert fetched.status_code == 200
    assert fetched.json()["number"] == "T01"

    updated = client.put(
        f"/api/v1/tables/{table_id}",
        json={"capacity": 6, "status": "occupied"},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "occupied"

    deleted = client.delete(f"/api/v1/tables/{table_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/v1/tables/{table_id}").status_code == 404


def test_table_not_found(client: TestClient) -> None:
    """Verify table endpoints report missing resources."""
    assert client.get("/api/v1/tables/missing").status_code == 404
    assert client.put("/api/v1/tables/missing", json={"number": "x"}).status_code == 404
    assert client.delete("/api/v1/tables/missing").status_code == 404


def test_table_session_lifecycle(client: TestClient) -> None:
    """Verify table session open, list, read, close and duplicate handling."""
    restaurant_id = _create_restaurant(client)
    branch_id = _create_branch(client, restaurant_id)
    table_response = client.post(
        "/api/v1/tables/",
        json={"number": "T02", "capacity": 2, "branch_id": branch_id},
    )
    assert table_response.status_code == 201
    table_id = table_response.json()["id"]

    opened = client.post(
        "/api/v1/table-sessions/",
        json={"table_id": table_id, "branch_id": branch_id, "opened_by": "user-1"},
    )
    assert opened.status_code == 201
    session_id = opened.json()["id"]
    assert opened.json()["status"] == "open"

    duplicate = client.post(
        "/api/v1/table-sessions/",
        json={"table_id": table_id, "branch_id": branch_id, "opened_by": "user-2"},
    )
    assert duplicate.status_code == 400

    listed = client.get(
        "/api/v1/table-sessions/",
        params={"branch_id": branch_id, "status": "open"},
    )
    assert listed.status_code == 200
    assert [item["id"] for item in listed.json()] == [session_id]

    fetched = client.get(f"/api/v1/table-sessions/{session_id}")
    assert fetched.status_code == 200

    closed = client.put(
        f"/api/v1/table-sessions/{session_id}/close",
        json={"closed_by": "user-1"},
    )
    assert closed.status_code == 200
    assert closed.json()["status"] == "closed"

    invalid_close = client.put(
        f"/api/v1/table-sessions/{session_id}/close",
        json={"closed_by": "user-1"},
    )
    assert invalid_close.status_code == 400


def test_table_session_not_found(client: TestClient) -> None:
    """Verify table session endpoints report missing resources."""
    assert client.get("/api/v1/table-sessions/missing").status_code == 404
    close = client.put(
        "/api/v1/table-sessions/missing/close",
        json={"closed_by": "user-1"},
    )
    assert close.status_code == 404
