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


# Individual permission bits
USER_READ = 1 << 0        # 1
USER_WRITE = 1 << 1       # 2
ORDER_CREATE = 1 << 2     # 4
ORDER_PROCESS = 1 << 3    # 8
PAYMENT_MAN = 1 << 4      # 16
MENU_MANAGE = 1 << 5      # 32
INVENTORY_MAN = 1 << 6    # 64
PROMO_MANAGE = 1 << 7     # 128

# Role bitmasks (composed from individual permissions)
ROLE_BITMASKS = {
    "CUSTOMER": 0,
    "CASHIER": USER_READ | ORDER_CREATE | ORDER_PROCESS | PAYMENT_MAN,
    "MANAGER": USER_READ | MENU_MANAGE | INVENTORY_MAN | PAYMENT_MAN | PROMO_MANAGE,
    "MARKETING": USER_READ | PROMO_MANAGE,
    "ORDER_MANAGER": USER_READ | ORDER_PROCESS | INVENTORY_MAN,
    "IT_ADMIN": USER_READ | USER_WRITE | MENU_MANAGE,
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
