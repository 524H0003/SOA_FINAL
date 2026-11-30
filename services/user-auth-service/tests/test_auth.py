"""Integration tests for UC-001, UC-002, UC-003, and /api/v1/auth/verify."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.session import UserSession
from app.models.user import User
from app.services.security.security_service import SecurityService

pytestmark = pytest.mark.integration


@pytest.mark.parametrize("identifier", ["email", "phone"])
def test_login_verify_profile_and_logout(
    client: TestClient,
    registered_user: User,
    identifier: str,
) -> None:
    """UC-001/002/003: Login by email or +84 phone, read/update profile, verify, logout."""
    value = registered_user.email if identifier == "email" else "+84901122334"
    login_resp = client.post(
        "/api/v1/auth/login",
        json={identifier: value, "password": "Password123"},
    )
    assert login_resp.status_code == 200
    assert login_resp.json()["permissions_bitmask"] == 1
    assert "httponly" in login_resp.headers["set-cookie"].lower()

    verify_resp = client.get("/api/v1/auth/verify")
    assert verify_resp.status_code == 200
    assert verify_resp.json()["sub"] == registered_user.id
    assert verify_resp.json()["permissions_bitmask"] == 1

    me_resp = client.get("/api/v1/users/me")
    assert me_resp.status_code == 200
    assert me_resp.json()["email"] == registered_user.email

    update_resp = client.put(
        "/api/v1/users/me",
        json={"full_name": "Updated Customer", "phone": "0905556677"},
    )
    assert update_resp.status_code == 200
    assert update_resp.json()["full_name"] == "Updated Customer"
    assert update_resp.json()["phone"] == "0905556677"

    access_cookie = client.cookies.get("access_token")
    assert access_cookie is not None

    logout_resp = client.post("/api/v1/auth/logout")
    assert logout_resp.status_code == 200

    # Even replaying the still-unexpired access_token cookie fails because DB session is revoked
    client.cookies.set("access_token", access_cookie)
    assert client.get("/api/v1/users/me").status_code == 401
    assert client.get("/api/v1/auth/verify").status_code == 401


def test_staff_profile_update_rejected_with_403(client: TestClient, admin_user: User) -> None:
    """UC-003: Staff accounts may read GET /users/me but receive 403 on PUT /users/me."""
    login = client.post(
        "/api/v1/auth/login",
        json={"email": admin_user.email, "password": "AdminPass123"},
    )
    assert login.status_code == 200
    assert client.get("/api/v1/users/me").status_code == 200

    edit = client.put("/api/v1/users/me", json={"full_name": "Self Edit Attempt"})
    assert edit.status_code == 403
    assert edit.json()["error"]["code"] == "STAFF_PROFILE_READ_ONLY"


def test_refresh_rotation_reuse_detection_and_inactivity_timeout(
    client: TestClient,
    registered_user: User,
    db_session: Session,
) -> None:
    """BR-003: Refresh rotates cookie, detects reuse, and enforces 5-min inactivity timeout."""
    login = client.post(
        "/api/v1/auth/login",
        json={"email": registered_user.email, "password": "Password123"},
    )
    assert login.status_code == 200
    refresh_1 = login.cookies.get("refresh_token")
    assert refresh_1 is not None

    rotated = client.post("/api/v1/auth/refresh")
    assert rotated.status_code == 200
    refresh_2 = rotated.cookies.get("refresh_token")
    assert refresh_2 is not None and refresh_2 != refresh_1

    # Reusing revoked refresh_1 revokes ALL user sessions including refresh_2
    client.cookies.set("refresh_token", refresh_1)
    reuse = client.post("/api/v1/auth/refresh")
    assert reuse.status_code == 401
    assert reuse.json()["error"]["code"] == "TOKEN_REUSE_DETECTED"

    client.cookies.set("refresh_token", refresh_2)
    assert client.post("/api/v1/auth/refresh").status_code == 401

    # Fresh login followed by simulated 6-min inactivity expires session on next /users/me call
    relogin = client.post(
        "/api/v1/auth/login",
        json={"email": registered_user.email, "password": "Password123"},
    )
    assert relogin.status_code == 200
    latest_session = (
        db_session.query(UserSession)
        .filter(UserSession.user_id == registered_user.id, UserSession.revoked_at.is_(None))
        .first()
    )
    assert latest_session is not None
    latest_session.last_seen_at = datetime.now(UTC) - timedelta(minutes=6)
    db_session.commit()

    stale_me = client.get("/api/v1/users/me")
    assert stale_me.status_code == 401
    assert stale_me.json()["error"]["code"] == "SESSION_INACTIVE"


def test_login_invalid_credentials_and_unauthenticated_me(
    client: TestClient,
    registered_user: User,
) -> None:
    """Verify generic 401 on wrong password/missing user and unauthenticated /users/me."""
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": registered_user.email, "password": "WrongPassword"},
    )
    assert bad.status_code == 401
    assert bad.json()["error"]["code"] == "INVALID_CREDENTIALS"
    assert client.get("/api/v1/users/me").status_code == 401


def test_session_status_public_for_anonymous_and_authenticated(
    client: TestClient,
    registered_user: User,
) -> None:
    """Public session status reports anonymous guests and live authenticated users."""
    anonymous = client.get("/api/v1/auth/session-status")
    assert anonymous.status_code == 200
    assert anonymous.json()["authenticated"] is False

    login = client.post(
        "/api/v1/auth/login",
        json={"email": registered_user.email, "password": "Password123"},
    )
    assert login.status_code == 200
    authenticated = client.get("/api/v1/auth/session-status")
    assert authenticated.status_code == 200
    assert authenticated.json()["authenticated"] is True
    assert authenticated.json()["user_id"] == registered_user.id
    assert authenticated.json()["permissions_bitmask"] == 1


def test_session_status_accepts_role_without_user_read(
    client: TestClient,
    kitchen_user: User,
) -> None:
    """Public session status must not require USER_READ for a valid live session."""
    login = client.post(
        "/api/v1/auth/login",
        json={"email": kitchen_user.email, "password": "KitchenPass123"},
    )
    assert login.status_code == 200

    response = client.get("/api/v1/auth/session-status")
    assert response.status_code == 200
    data = response.json()
    assert data["authenticated"] is True
    assert data["user_id"] == kitchen_user.id
    assert data["role_name"] == "KITCHEN_KDS"
    assert data["permissions_bitmask"] == 17
