"""Unit tests for user-auth Pydantic schemas."""

import pytest

from app.schemas.auth.user_login_request import UserLoginRequest
from app.schemas.auth.user_login_response import UserLoginResponse
from app.schemas.role.role_assign_request import RoleAssignRequest
from app.schemas.user.update_user_profile_request import UpdateUserRequest
from app.schemas.user.user_profile_response import UserResponse
from app.schemas.user.user_register_request import UserRegisterRequest

pytestmark = pytest.mark.unit


def test_auth_schemas_validate_payloads() -> None:
    """Verify login request and response schemas."""
    sample = "demo123"
    value = "token"
    expected_scheme = "bearer"
    request = UserLoginRequest(email="student@university.edu.vn", password=sample)
    response = UserLoginResponse(access_token=value, permissions_bitmask=1)

    assert request.email == "student@university.edu.vn"
    assert response.token_type == expected_scheme
    assert response.permissions_bitmask == 1


def test_role_assign_request_validates_payload() -> None:
    """Verify role assignment schema fields."""
    request = RoleAssignRequest(user_id="user-1", role_id="role-1", bitmask_permissions=3)

    assert request.user_id == "user-1"
    assert request.role_id == "role-1"
    assert request.bitmask_permissions == 3


def test_user_schemas_validate_payloads() -> None:
    """Verify user update, profile and registration schemas."""
    update_request = UpdateUserRequest(
        email="student@university.edu.vn",
        full_name="Student",
        phone="0900000000",
        status="active",
    )
    profile = UserResponse(
        id="user-1",
        email="student@university.edu.vn",
        full_name="Student",
        status="active",
        permissions_bitmask=1,
    )
    sample = "securePass123"
    registration = UserRegisterRequest(
        email="student@university.edu.vn",
        password=sample,
        full_name="Student",
        phone="0900000000",
    )

    assert update_request.email == "student@university.edu.vn"
    assert profile.id == "user-1"
    assert registration.password == sample
