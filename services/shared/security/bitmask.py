"""16-bit RBAC bitmask permission constants, role mappings, and evaluators."""

from shared.security.user_claims import UserClaims

# 16-bit permission flags (bits 0-13 assigned, bits 14-15 reserved)
USER_READ = 1 << 0  # 1
USER_WRITE = 1 << 1  # 2
MENU_MANAGE = 1 << 2  # 4
ORDER_CREATE = 1 << 3  # 8
ORDER_PROCESS = 1 << 4  # 16
INVENTORY_MAN = 1 << 5  # 32
PAYMENT_MAN = 1 << 6  # 64
PROMO_MANAGE = 1 << 7  # 128
INVENTORY_PRICE_WRITE = 1 << 8  # 256
SHELF_LIFE_CONFIG = 1 << 9  # 512
REPORT_VIEW = 1 << 10  # 1024
SUPPLIER_MANAGE = 1 << 11  # 2048
RECIPE_MANAGE = 1 << 12  # 4096
PO_MANAGE = 1 << 13  # 8192

MAX_RBAC_BITMASK = (1 << 16) - 1  # 65535

PERMISSION_CATALOG: tuple[dict[str, int | str], ...] = (
    {"bit": 0, "value": USER_READ, "code": "USER_READ", "scope": "Read personal profile"},
    {"bit": 1, "value": USER_WRITE, "code": "USER_WRITE", "scope": "Manage staff and roles"},
    {"bit": 2, "value": MENU_MANAGE, "code": "MENU_MANAGE", "scope": "Manage branches and menu"},
    {"bit": 3, "value": ORDER_CREATE, "code": "ORDER_CREATE", "scope": "Manage tables and orders"},
    {"bit": 4, "value": ORDER_PROCESS, "code": "ORDER_PROCESS", "scope": "KDS and date labels"},
    {
        "bit": 5,
        "value": INVENTORY_MAN,
        "code": "INVENTORY_MAN",
        "scope": "Manage stock and stocktake",
    },
    {"bit": 6, "value": PAYMENT_MAN, "code": "PAYMENT_MAN", "scope": "Cash, settlement, reconcile"},
    {"bit": 7, "value": PROMO_MANAGE, "code": "PROMO_MANAGE", "scope": "Campaigns and vouchers"},
    {
        "bit": 8,
        "value": INVENTORY_PRICE_WRITE,
        "code": "INVENTORY_PRICE_WRITE",
        "scope": "Update ingredient unit prices",
    },
    {
        "bit": 9,
        "value": SHELF_LIFE_CONFIG,
        "code": "SHELF_LIFE_CONFIG",
        "scope": "Configure shelf-life rules and templates",
    },
    {"bit": 10, "value": REPORT_VIEW, "code": "REPORT_VIEW", "scope": "View reports and reviews"},
    {
        "bit": 11,
        "value": SUPPLIER_MANAGE,
        "code": "SUPPLIER_MANAGE",
        "scope": "Manage suppliers and primary/backup config",
    },
    {
        "bit": 12,
        "value": RECIPE_MANAGE,
        "code": "RECIPE_MANAGE",
        "scope": "Manage dish recipes and BOM",
    },
    {
        "bit": 13,
        "value": PO_MANAGE,
        "code": "PO_MANAGE",
        "scope": "Create, receive, and cancel purchase orders",
    },
)

# Canonical 6 preset roles
ROLE_BITMASKS: dict[str, int] = {
    "CUSTOMER": USER_READ,  # 1
    "WAITER_CASHIER": USER_READ | ORDER_CREATE | PAYMENT_MAN,  # 73
    "KITCHEN_KDS": USER_READ | ORDER_PROCESS,  # 17
    "MARKETING": USER_READ | PROMO_MANAGE,  # 129
    "MANAGER": (
        USER_READ
        | ORDER_CREATE
        | INVENTORY_MAN
        | PAYMENT_MAN
        | REPORT_VIEW
        | RECIPE_MANAGE
        | PO_MANAGE
    ),  # 13417
    "IT_ADMIN": (
        USER_READ
        | USER_WRITE
        | MENU_MANAGE
        | INVENTORY_PRICE_WRITE
        | SHELF_LIFE_CONFIG
        | SUPPLIER_MANAGE
        | RECIPE_MANAGE
    ),  # 6919
}


def get_role_bitmask(role_name: str) -> int:
    """Return preset 16-bit bitmask for a canonical role name."""
    return ROLE_BITMASKS.get(role_name, 0)


def has_permission(user_bitmask: int, required_bitmask: int) -> bool:
    """Return True when user_bitmask includes every bit in required_bitmask."""
    return (user_bitmask & required_bitmask) == required_bitmask


def has_any_permission(user_bitmask: int, required_bitmasks: list[int]) -> bool:
    """Return True when user_bitmask satisfies at least one required bitmask."""
    return any(has_permission(user_bitmask, req) for req in required_bitmasks)


def has_all_permissions(user_bitmask: int, required_bitmasks: list[int]) -> bool:
    """Return True when user_bitmask satisfies every required bitmask."""
    return all(has_permission(user_bitmask, req) for req in required_bitmasks)


def get_user_claims_from_token(token_data: dict[str, object]) -> UserClaims:
    """Validate and construct UserClaims from a decoded token dictionary."""
    return UserClaims.model_validate(token_data)
