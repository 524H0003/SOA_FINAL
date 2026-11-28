"""Isolated unit tests for schemas, phone normalization, rate limiting, and security."""

from datetime import UTC, date, datetime, timedelta

import pytest
from fastapi import HTTPException
from pydantic import ValidationError
from starlette.responses import Response

from app.core.config import settings
from app.helpers.phone_normalizer import PhoneNormalizer
from app.helpers.rate_limiter import RateLimiter
from app.models.session import UserSession
from app.schemas.role.role_create_request import RoleCreateRequest
from app.schemas.user.admin_create_user_request import AdminCreateUserRequest
from app.schemas.user.create_user_request import CreateUserRequest
from app.schemas.user.update_user_request import UpdateUserRequest
from app.schemas.user.users import LoginRequest
from app.services.security.security_service import SecurityService

pytestmark = pytest.mark.unit


def test_phone_normalizer_accepts_vn_formats_and_rejects_invalid() -> None:
    """Verify Vietnam phone normalization across +84, 84, and 0 prefixes."""
    assert PhoneNormalizer.normalize("+84 901-234-567") == "0901234567"
    assert PhoneNormalizer.normalize("84987654321") == "0987654321"
    assert PhoneNormalizer.normalize("0351234567") == "0351234567"
    assert PhoneNormalizer.normalize("   ") is None
    assert PhoneNormalizer.normalize(None) is None
    with pytest.raises(ValueError, match="Invalid Vietnam phone"):
        PhoneNormalizer.normalize("12345")


def test_create_user_schema_enforces_8_char_password_and_forbids_extras() -> None:
    """BR-001 requires minimum 8 characters and strict extra field rejection."""
    with pytest.raises(ValidationError):
        CreateUserRequest(email="a@hotpot.vn", password="short")  # noqa: S106

    with pytest.raises(ValidationError):
        CreateUserRequest.model_validate(
            {
                "email": "a@hotpot.vn",
                "password": "ValidPass123",
                "role_name": "IT_ADMIN",
            }
        )

    valid = CreateUserRequest(
        email="a@hotpot.vn",
        password="ValidPass123",  # noqa: S106
        full_name="Nguyen Van A",
        phone="+84901234567",
        date_of_birth=date(2000, 1, 15),
    )
    assert valid.phone == "0901234567"


def test_login_update_admin_and_role_schemas() -> None:
    """Verify LoginRequest identifier check, UpdateUserRequest email block, and 16-bit max."""
    with pytest.raises(ValidationError):
        LoginRequest(password="Password123")  # noqa: S106

    login_phone = LoginRequest(phone="+84901234567", password="Password123")  # noqa: S106
    assert login_phone.phone == "0901234567"

    with pytest.raises(ValidationError):
        UpdateUserRequest.model_validate({"email": "hack@hotpot.vn"})

    staff_req = AdminCreateUserRequest(
        email="staff@hotpot.vn",
        password="StaffPass123",  # noqa: S106
        full_name="Staff One",
        role_name="WAITER_CASHIER",
        branch_id="branch-q1",
    )
    assert staff_req.branch_id == "branch-q1"

    with pytest.raises(ValidationError):
        RoleCreateRequest(role_name="OVERFLOW", role_bitmask=70000)


def test_security_service_hashing_jwt_and_cookie_flags(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify bcrypt, O(1) SHA-256 refresh hash, JWT claims, and Secure cookie flag."""
    hashed = SecurityService.hash_password("StrongPass123")
    assert SecurityService.verify_password("StrongPass123", hashed)
    assert not SecurityService.verify_password("WrongPass123", hashed)

    raw_refresh = SecurityService.create_refresh_token()
    assert len(SecurityService.hash_refresh_token(raw_refresh)) == 64

    payload = SecurityService.build_token_payload(
        user_id="u-1",
        email="u@hotpot.vn",
        role_name="MANAGER",
        permissions_bitmask=3305,
        session_id="s-1",
        branch_id="branch-q1",
    )
    token = SecurityService.create_access_token(payload)
    decoded = SecurityService.decode_access_token(token)
    assert decoded is not None
    assert decoded["permissions_bitmask"] == 3305
    assert decoded["branch_id"] == "branch-q1"
    assert isinstance(decoded["iat"], int)
    assert isinstance(decoded["exp"], int)
    assert SecurityService.decode_access_token("not-a-jwt") is None

    monkeypatch.setattr(settings, "COOKIE_SECURE", True)
    response = Response()
    SecurityService.set_auth_cookies(response, token, raw_refresh)
    set_cookie_headers = response.headers.getlist("set-cookie")
    assert len(set_cookie_headers) == 2
    assert all("httponly" in header.lower() for header in set_cookie_headers)
    assert all("secure" in header.lower() for header in set_cookie_headers)


def test_rate_limiter_and_session_timeout_checks(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify sliding-window 429 limit and naive/aware SQLite datetime handling."""
    monkeypatch.setattr(settings, "AUTH_RATE_LIMIT_MAX_ATTEMPTS", 2)
    limiter = RateLimiter()
    limiter.check("login", "127.0.0.1:test")
    limiter.check("login", "127.0.0.1:test")
    with pytest.raises(HTTPException) as exc:
        limiter.check("login", "127.0.0.1:test")
    assert exc.value.status_code == 429
    limiter.reset()

    naive_future = datetime.now(UTC).replace(tzinfo=None) + timedelta(hours=1)
    naive_past = datetime.now(UTC).replace(tzinfo=None) - timedelta(minutes=10)
    session = UserSession(
        user_id="u-1",
        session_hash="a" * 64,
        expires_at=naive_future,
        last_seen_at=naive_past,
        revoked_at=None,
    )
    assert session.is_active() is True
    assert session.is_inactive(5) is True
