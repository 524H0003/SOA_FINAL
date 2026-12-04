"""In-memory mock peer state for Payment Service integration and unit tests."""

import json
from dataclasses import dataclass, field

import httpx

from shared.security.bitmask import ROLE_BITMASKS


@dataclass
class MockPeerState:
    """Mutable state backing mocked Auth, Order, Restaurant, Inventory, and Promotion clients."""

    tokens: dict[str, dict[str, object]] = field(default_factory=dict)
    sessions_by_qr: dict[str, dict[str, object]] = field(default_factory=dict)
    orders: dict[str, dict[str, object]] = field(default_factory=dict)
    locked_order_ids: list[str] = field(default_factory=list)
    protected_stock_holds: list[str] = field(default_factory=list)
    protected_voucher_holds: list[str] = field(default_factory=list)
    closed_session_ids: list[str] = field(default_factory=list)
    close_session_status: int = 200
    fail_protect_stock: bool = False

    def seed_defaults(self) -> None:
        """Populate canonical RBAC tokens, table sessions, and quoted orders."""
        self.tokens = {
            "tok_waiter": {
                "sub": "u-waiter",
                "email": "waiter@lau.vn",
                "role_name": "WAITER_CASHIER",
                "branch_id": "b1",
                "permissions_bitmask": ROLE_BITMASKS["WAITER_CASHIER"],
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
        self.sessions_by_qr = {
            "qr_s1": {
                "id": "s1",
                "branch_id": "b1",
                "table_id": "t1",
                "status": "OPEN",
                "qr_token": "qr_s1",
            },
            "qr_s2": {
                "id": "s2",
                "branch_id": "b1",
                "table_id": "t2",
                "status": "OPEN",
                "qr_token": "qr_s2",
            },
        }
        self.orders = {
            "ord-1": {
                "id": "ord-1",
                "user_id": "u-cust",
                "session_id": "s1",
                "branch_id": "b1",
                "status": "INVENTORY_RESERVED",
                "total_amount": "200000.00",
                "quote_version": 1,
                "active_quote": {
                    "id": "q1",
                    "version": 1,
                    "total_amount": "200000.00",
                    "status": "ACTIVE",
                    "hold_references": {
                        "stock_hold_ids": ["sh-1"],
                        "voucher_hold_ids": ["vh-1"],
                    },
                },
            },
            "ord-2": {
                "id": "ord-2",
                "user_id": "u-cust",
                "session_id": "s1",
                "branch_id": "b1",
                "status": "INVENTORY_RESERVED",
                "total_amount": "150000.00",
                "quote_version": 1,
                "active_quote": {
                    "id": "q2",
                    "version": 1,
                    "total_amount": "150000.00",
                    "status": "ACTIVE",
                    "hold_references": {"stock_hold_ids": ["sh-2"], "voucher_hold_ids": []},
                },
            },
            "ord-unquoted": {
                "id": "ord-unquoted",
                "user_id": "u-cust",
                "session_id": "s1",
                "branch_id": "b1",
                "status": "PENDING",
                "total_amount": "100000.00",
                "quote_version": 0,
                "active_quote": None,
            },
        }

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
        """Simulate Order Service GET /orders, GET /orders/{id}, and POST /lock-payment."""
        path = request.url.path
        if request.method == "GET" and path == "/api/v1/orders":
            sid = request.url.params.get("session_id")
            matched = [o for o in self.orders.values() if sid is None or o.get("session_id") == sid]
            return httpx.Response(200, json=matched)
        if request.method == "GET" and path.startswith("/api/v1/orders/"):
            oid = path.rsplit("/", 1)[-1]
            if oid in self.orders:
                return httpx.Response(200, json=self.orders[oid])
            return httpx.Response(404, json={"detail": "Order not found"})
        if request.method == "POST" and path.endswith("/lock-payment"):
            oid = path.split("/")[4]
            if oid in self.orders:
                self.locked_order_ids.append(oid)
                self.orders[oid]["status"] = "PAYMENT_PENDING"
                return httpx.Response(200, json=self.orders[oid])
            return httpx.Response(404, json={"detail": "Order not found"})
        return httpx.Response(404, json={"detail": "Not found"})

    def restaurant_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate Restaurant Service QR lookup and UC-011 close_session."""
        if request.method == "GET" and request.url.path == "/api/v1/table-sessions":
            qr = request.url.params.get("qr_token", "")
            session = self.sessions_by_qr.get(qr)
            return httpx.Response(200, json=[session] if session else [])
        if request.method == "POST" and request.url.path == "/api/v1/table-sessions/close":
            body: dict[str, object] = json.loads(request.content.decode())
            if self.close_session_status == 200:
                sid = body.get("session_id")
                if isinstance(sid, str):
                    self.closed_session_ids.append(sid)
                return httpx.Response(200, json={"id": sid, "status": "CLOSED"})
            return httpx.Response(
                self.close_session_status,
                json={"detail": {"code": "KITCHEN_INCOMPLETE", "message": "Dishes still cooking"}},
            )
        return httpx.Response(404, json={"detail": "Not found"})

    def inventory_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate POST /api/v1/holds/{hold_id}/protect."""
        if self.fail_protect_stock:
            return httpx.Response(409, json={"detail": "Hold expired"})
        if request.method == "POST" and request.url.path.endswith("/protect"):
            hold_id = request.url.path.split("/")[4]
            self.protected_stock_holds.append(hold_id)
            return httpx.Response(200, json={"hold_id": hold_id, "status": "PAYMENT_PENDING"})
        return httpx.Response(404, json={"detail": "Not found"})

    def promotion_handler(self, request: httpx.Request) -> httpx.Response:
        """Simulate POST /api/v1/voucher-holds/{hold_id}/protect."""
        if request.method == "POST" and request.url.path.endswith("/protect"):
            hold_id = request.url.path.split("/")[4]
            self.protected_voucher_holds.append(hold_id)
            return httpx.Response(200, json={"hold_id": hold_id, "status": "PAYMENT_PENDING"})
        return httpx.Response(404, json={"detail": "Not found"})
