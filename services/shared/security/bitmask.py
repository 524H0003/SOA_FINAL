"""Bitmask-based RBAC utilities."""

from pydantic import BaseModel


class UserClaims(BaseModel):
    """User claims from JWT token."""

    sub: str
    email: str
    role_name: str
    permissions_bitmask: int
    session_id: str | None = None
    exp: int
    iat: int


ROLE_BITMASKS = {
    "CUSTOMER": 0,
    "CASHIER": 1 << 0,  # 1
    "MANAGER": 1 << 1,  # 2
    "MARKETING": 1 << 2,  # 4
    "ORDER_MANAGER": 1 << 3,  # 8
    "IT_ADMIN": 1 << 4,  # 16
}


def get_role_bitmask(role_name: str) -> int:
    """Get bitmask for a role name."""
    return ROLE_BITMASKS.get(role_name, 0)


def has_permission(user_bitmask: int, required_bitmask: int) -> bool:
    """Check if user has required permission."""
    return (user_bitmask & required_bitmask) == required_bitmask


def has_any_permission(user_bitmask: int, required_bitmasks: list[int]) -> bool:
    """Check if user has any of the required permissions."""
    return any(has_permission(user_bitmask, req) for req in required_bitmasks)


def has_all_permissions(user_bitmask: int, required_bitmasks: list[int]) -> bool:
    """Check if user has all required permissions."""
    return all(has_permission(user_bitmask, req) for req in required_bitmasks)


def get_user_claims_from_token(token_data: dict[str, object]) -> UserClaims:
    """Extract and validate user claims from token data."""
    return UserClaims(
        sub=token_data["sub"],
        email=token_data["email"],
        role_name=token_data["role_name"],
        permissions_bitmask=token_data["permissions_bitmask"],
        session_id=token_data.get("session_id"),
        exp=token_data["exp"],
        iat=token_data["iat"],
    )
