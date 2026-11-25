"""Authentication integration tests against an isolated memory database."""

from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.security.SecurityService import SecurityService

pytestmark = pytest.mark.integration


def test_register_user_success(client: TestClient, db_session: Session) -> None:
    """Verify test register user success behavior."""
    payload = {
        "email": "newuser@restaurant.com",
        "password": "securepassword123",
        "name": "Nguyen Van A",
        "phone": "0901122334",
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == payload["email"]
    assert data["name"] == payload["name"]
    assert data["permissions_bitmask"] == 0
    assert UUID(data["user_id"]).version == 4
    user = db_session.get(User, data["user_id"])
    assert user is not None
    assert user.created_at is not None
    assert user.updated_at is not None
    assert user.password_hash != payload["password"]
    assert SecurityService.verify_password(payload["password"], str(user.password_hash))


@pytest.mark.parametrize(
    ("email", "phone", "detail"),
    [
        ("admin@restaurant.com", "0900000000", "Email already registered"),
        ("other@restaurant.com", "0901122334", "Phone number already registered"),
    ],
)
def test_register_duplicate(
    client: TestClient,
    registered_user: User,
    email: str,
    phone: str,
    detail: str,
) -> None:
    """Verify test register duplicate behavior."""
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "phone": phone,
            "password": "password123",
            "name": "Duplicate",
        },
    )
    assert response.status_code == 400
    # Error envelope format includes error, message, details and request_id fields.
    assert response.json()["message"] == detail


@pytest.mark.parametrize("identifier", ["email", "phone"])
def test_login_success(client: TestClient, registered_user: User, identifier: str) -> None:
    """Verify test login success behavior."""
    value = registered_user.email if identifier == "email" else registered_user.phone
    response = client.post(
        "/api/v1/auth/login",
        json={
            identifier: value,
            "password": "adminpassword",
        },
    )
    assert response.status_code == 200
    assert response.json()["user_id"] == registered_user.id
    token = response.cookies.get("access_token")
    assert token is not None
    assert "httponly" in response.headers["set-cookie"].lower()
    payload = SecurityService.decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == registered_user.id
    me = client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == registered_user.email


@pytest.mark.parametrize(
    "email,password",
    [
        ("admin@restaurant.com", "wrongpassword"),
        ("missing@restaurant.com", "adminpassword"),
    ],
)
def test_login_rejects_invalid_credentials(
    client: TestClient,
    registered_user: User,
    email: str,
    password: str,
) -> None:
    """Verify test login rejects invalid credentials behavior."""
    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 401
    assert "access_token" not in client.cookies
    # Error envelope format
    assert response.json()["message"] == "Invalid email/phone or password"


def test_refresh_token_rotation(client: TestClient, registered_user: User) -> None:
    # Login first
    """Verify test refresh token rotation behavior."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": registered_user.email,
            "password": "adminpassword",
        },
    )
    assert response.status_code == 200
    old_refresh = response.cookies.get("refresh_token")
    assert old_refresh is not None

    # Refresh
    response = client.post("/api/v1/auth/refresh")
    assert response.status_code == 200
    new_refresh = response.cookies.get("refresh_token")
    assert new_refresh is not None
    assert new_refresh != old_refresh

    # Old refresh token should be invalid (reuse detection triggers)
    client.cookies.set("refresh_token", old_refresh)
    response = client.post("/api/v1/auth/refresh")
    assert response.status_code == 401
    assert "reuse" in response.json()["message"].lower()


def test_refresh_reuse_detection_revokes_all(client: TestClient, registered_user: User) -> None:
    # Login
    """Verify test refresh reuse detection revokes all behavior."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": registered_user.email,
            "password": "adminpassword",
        },
    )
    assert response.status_code == 200
    refresh1 = response.cookies.get("refresh_token")
    assert refresh1 is not None

    # First refresh
    response = client.post("/api/v1/auth/refresh")
    assert response.status_code == 200
    refresh2 = response.cookies.get("refresh_token")
    assert refresh2 is not None

    # Try to use refresh1 again (reuse)
    client.cookies.set("refresh_token", refresh1)
    response = client.post("/api/v1/auth/refresh")
    assert response.status_code == 401
    assert "reuse" in response.json()["message"].lower()

    # Even refresh2 should now be invalid (all sessions revoked)
    client.cookies.set("refresh_token", refresh2)
    response = client.post("/api/v1/auth/refresh")
    assert response.status_code == 401


def test_logout_revokes_session(client: TestClient, registered_user: User) -> None:
    """Verify test logout revokes session behavior."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": registered_user.email,
            "password": "adminpassword",
        },
    )
    assert response.status_code == 200
    refresh = response.cookies.get("refresh_token")
    assert refresh is not None

    response = client.post("/api/v1/auth/logout")
    assert response.status_code == 200

    # Refresh should fail after logout (reuse detection triggers)
    client.cookies.set("refresh_token", refresh)
    response = client.post("/api/v1/auth/refresh")
    assert response.status_code == 401
    assert "reuse" in response.json()["message"].lower()


def test_get_me_forbidden_without_cookie(client: TestClient) -> None:
    """Verify test get me forbidden without cookie behavior."""
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json()["message"] == "Authentication required"


def test_update_me(client: TestClient, registered_user: User) -> None:
    """Verify test update me behavior."""
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": registered_user.email,
            "password": "adminpassword",
        },
    )
    assert response.status_code == 200

    response = client.put("/api/v1/auth/me", json={"name": "Updated Name"})
    assert response.status_code == 200
    assert response.json()["name"] == "Updated Name"
