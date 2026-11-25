"""Unit tests for user-auth Pydantic schemas."""

import pytest
from pydantic import ValidationError

from app.schemas.address.add_address_request import AddAddressRequest
from app.schemas.address.address import Address
from app.schemas.address.address_physical import AddressPhysical
from app.schemas.address.delete_address_request import DeleteAddressRequest
from app.schemas.address.set_default_address_request import SetDefaultAddressRequest
from app.schemas.address.update_address_request import UpdateAddressRequest
from app.schemas.auth.user_login_request import UserLoginRequest
from app.schemas.auth.user_login_response import UserLoginResponse
from app.schemas.role.role_assign_request import RoleAssignRequest
from app.schemas.user.update_user_profile_request import UpdateUserRequest
from app.schemas.user.user_profile_response import UserResponse
from app.schemas.user.user_register_request import UserRegisterRequest
from app.schemas.user.user_schemas import AddressCoordinate

pytestmark = pytest.mark.unit


def _address() -> Address:
    """Build a valid address schema for reuse in tests."""
    return Address(
        physical=AddressPhysical(street="1 Main Street", city="Ho Chi Minh City"),
        coordinate=AddressCoordinate(latitude=10.8231, longitude=106.6297),
        label="Home",
        is_default=True,
    )


def test_address_schemas_validate_nested_values() -> None:
    """Verify physical, coordinate and composite address schemas."""
    physical = AddressPhysical(street="1 Main Street", ward="Ward 1", city="Da Nang")
    coordinate = AddressCoordinate(latitude=16.0544, longitude=108.2022)
    address = Address(physical=physical, coordinate=coordinate)

    assert physical.country == "Vietnam"
    assert coordinate.latitude == 16.0544
    assert address.physical.street == "1 Main Street"
    assert address.coordinate.longitude == 108.2022
    assert address.label is None
    assert address.is_default is False


def test_address_coordinate_rejects_out_of_range_latitude() -> None:
    """Verify coordinate validation rejects invalid latitude."""
    with pytest.raises(ValidationError):
        AddressCoordinate(latitude=91, longitude=0)


def test_address_request_schemas_validate_payloads() -> None:
    """Verify address request schemas accept valid payloads."""
    address = _address()
    add_request = AddAddressRequest(address=address)
    delete_request = DeleteAddressRequest(address_id="address-1")
    default_request = SetDefaultAddressRequest(address_id="address-1")
    update_request = UpdateAddressRequest(address_id="address-1", address=address)

    assert add_request.address.label == "Home"
    assert delete_request.address_id == "address-1"
    assert default_request.address_id == "address-1"
    assert update_request.address.is_default is True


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
    address = _address()
    update_request = UpdateUserRequest(
        email="student@university.edu.vn",
        full_name="Student",
        phone="0900000000",
        status="active",
        addresses=[address],
    )
    profile = UserResponse(
        id="user-1",
        email="student@university.edu.vn",
        full_name="Student",
        status="active",
        permissions_bitmask=1,
        addresses=[address],
    )
    sample = "securePass123"
    registration = UserRegisterRequest(
        email="student@university.edu.vn",
        password=sample,
        full_name="Student",
        phone="0900000000",
        addresses=[address],
    )

    assert update_request.addresses == [address]
    assert profile.id == "user-1"
    assert profile.addresses == [address]
    assert registration.password == sample
    assert registration.addresses == [address]
