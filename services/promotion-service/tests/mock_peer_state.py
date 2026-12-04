"""In-memory mock peer state for Promotion Service integration and unit tests."""

from dataclasses import dataclass, field

import httpx

from shared.security.bitmask import ROLE_BITMASKS


@dataclass
class MockPeerState:
    """Mutable state backing mocked User Auth, Order, Inventory, and Payment transports."""

    tokens: dict[str, dict[str, object]] = field(default_factory=dict)
    completed_orders: list[dict[str, object]] = field(default_factory=list)
    ingredient_prices: list[dict[str, object]] = field(default_factory=list)
    active_recipes: list[dict[str, object]] = field(default_factory=list)
    succeeded_txs: list[dict[str, object]] = field(default_factory=list)
    tip_records: list[dict[str, object]] = field(default_factory=list)

    def seed_defaults(self) -> None:
        """Populate canonical RBAC tokens and sample reporting data."""
        self.tokens = {
            "tok_admin": {
                "sub": "u-admin",
                "email": "admin@lau.vn",
                "role_name": "IT_ADMIN",
                "branch_id": None,
                "permissions_bitmask": ROLE_BITMASKS["IT_ADMIN"],
                "exp": 9999999999,
            },
            "tok_marketing": {
                "sub": "u-mkt",
                "email": "mkt@lau.vn",
                "role_name": "MARKETING",
                "branch_id": "b1",
                "permissions_bitmask": ROLE_BITMASKS["MARKETING"],
                "exp": 9999999999,
            },
            "tok_manager": {
                "sub": "u-mgr",
                "email": "mgr@lau.vn",
                "role_name": "MANAGER",
                "branch_id": "b1",
                "permissions_bitmask": ROLE_BITMASKS["MANAGER"],
                "exp": 9999999999,
            },
            "tok_customer": {
                "sub": "u-cust",
                "email": "cust@lau.vn",
                "role_name": "CUSTOMER",
                "branch_id": None,
                "permissions_bitmask": ROLE_BITMASKS["CUSTOMER"],
                "exp": 9999999999,
            },
        }
        self.ingredient_prices = [
            {"ingredient_id": "ing-beef", "unit_cost": "100000.00"},
            {"ingredient_id": "ing-broth", "unit_cost": "20000.00"},
        ]
        self.active_recipes = [
            {
                "menu_item_id": "dish-mala",
                "is_active": True,
                "items": [
                    {"ingredient_id": "ing-beef", "quantity_per_unit": "0.30"},
                    {"ingredient_id": "ing-broth", "quantity_per_unit": "1.00"},
                ],
            }
        ]

    def auth_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate GET /api/v1/auth/verify."""
        cookie_hdr = request.headers.get("cookie", "")
        token = ""
        for part in cookie_hdr.split(";"):
            part = part.strip()
            if part.startswith("access_token="):
                token = part.split("=", 1)[1]
        if token in self.tokens:
            return httpx.Response(200, json=self.tokens[token])
        return httpx.Response(401, json={"detail": "Unauthorized"})

    def order_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate GET /api/v1/orders?status=COMPLETED."""
        if request.url.path == "/api/v1/orders":
            return httpx.Response(200, json=self.completed_orders)
        return httpx.Response(404, json={"detail": "Not found"})

    def inventory_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate GET /api/v1/ingredients/prices and GET /api/v1/recipes."""
        if request.url.path == "/api/v1/ingredients/prices":
            return httpx.Response(200, json=self.ingredient_prices)
        if request.url.path == "/api/v1/recipes":
            return httpx.Response(200, json=self.active_recipes)
        return httpx.Response(404, json={"detail": "Not found"})

    def payment_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate GET /api/v1/payments/transactions and GET /api/v1/payments/tips."""
        if request.url.path == "/api/v1/payments/transactions":
            return httpx.Response(200, json=self.succeeded_txs)
        if request.url.path == "/api/v1/payments/tips":
            return httpx.Response(200, json={"records": self.tip_records})
        return httpx.Response(404, json={"detail": "Not found"})
