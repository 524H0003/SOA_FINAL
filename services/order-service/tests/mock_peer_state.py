"""Stateful httpx.MockTransport harness for Auth, Restaurant, Inventory, Payment, Promotion."""

from decimal import Decimal

import httpx

from shared.security.user_claims import UserClaims


def _extract_cookie(cookie_header: str, name: str) -> str | None:
    """Extract a named cookie value from a Cookie HTTP header."""
    for part in cookie_header.split(";"):
        key, sep, value = part.strip().partition("=")
        if sep and key == name:
            return value
    return None


class MockPeerState:
    """Mutable peer responder registry for Order Service integration and unit tests."""

    def __init__(self) -> None:
        """Initialize peer registries and call trackers."""
        self.tokens: dict[str, UserClaims] = {}
        self.sessions_by_qr: dict[str, dict[str, object]] = {}
        self.menu_items: dict[str, dict[str, object]] = {}
        self.tax_rates: dict[str, Decimal] = {}
        self.order_payments: dict[str, list[dict[str, str]]] = {}
        self.vouchers: dict[str, Decimal] = {}
        self.fail_inventory_create_status: int | None = None
        self.fail_inventory_release: bool = False
        self.fail_voucher_release: bool = False
        self.hold_counter: int = 0
        self.voucher_counter: int = 0
        self.released_stock_holds: list[str] = []
        self.released_voucher_holds: list[str] = []

    def register_token(
        self,
        token: str,
        *,
        role_name: str,
        permissions_bitmask: int,
        branch_id: str | None = None,
        sub: str = "user-1",
    ) -> dict[str, str]:
        """Register an access_token cookie mapped to UserClaims."""
        self.tokens[token] = UserClaims(
            sub=sub,
            email=f"{token}@hotpot.local",
            role_name=role_name,
            permissions_bitmask=permissions_bitmask,
            branch_id=branch_id,
            exp=4_102_444_800,
        )
        return {"Cookie": f"access_token={token}"}

    def auth_transport(self) -> httpx.MockTransport:
        """Serve GET /api/v1/auth/verify."""

        def _handler(request: httpx.Request) -> httpx.Response:
            token = _extract_cookie(request.headers.get("cookie", ""), "access_token")
            if token is None or token not in self.tokens:
                return httpx.Response(401, json={"detail": "Invalid session"})
            return httpx.Response(200, json=self.tokens[token].model_dump())

        return httpx.MockTransport(_handler)

    def restaurant_transport(self) -> httpx.MockTransport:
        """Serve table-sessions, menu-items, and tax-configs endpoints."""

        def _handler(request: httpx.Request) -> httpx.Response:
            path = request.url.path
            if path == "/api/v1/table-sessions":
                qr = request.url.params.get("qr_token", "")
                ses = self.sessions_by_qr.get(qr)
                return httpx.Response(200, json=[ses] if ses is not None else [])
            if path.startswith("/api/v1/menu-items/"):
                mid = path.removeprefix("/api/v1/menu-items/")
                item = self.menu_items.get(mid)
                if item is None:
                    return httpx.Response(404, json={"detail": "Menu item not found"})
                return httpx.Response(200, json=item)
            if path == "/api/v1/tax-configs":
                bid = request.url.params.get("branch_id", "")
                rate = self.tax_rates.get(bid)
                if rate is None:
                    return httpx.Response(200, json=[])
                return httpx.Response(200, json=[{"branch_id": bid, "tax_rate": str(rate)}])
            return httpx.Response(404, json={"detail": "Not found"})

        return httpx.MockTransport(_handler)

    def inventory_transport(self) -> httpx.MockTransport:
        """Serve POST /api/v1/holds and POST /api/v1/holds/{id}/release."""

        def _handler(request: httpx.Request) -> httpx.Response:
            path = request.url.path
            if request.method == "POST" and path == "/api/v1/holds":
                if self.fail_inventory_create_status is not None:
                    return httpx.Response(
                        self.fail_inventory_create_status,
                        json={"detail": {"code": "INSUFFICIENT_STOCK", "message": "Out of stock"}},
                    )
                self.hold_counter += 1
                return httpx.Response(
                    201,
                    json={
                        "hold_id": f"inv-hold-{self.hold_counter}",
                        "order_id": "order",
                        "quote_version": 1,
                        "status": "RESERVED",
                    },
                )
            if request.method == "POST" and path.endswith("/release"):
                hold_id = path.removeprefix("/api/v1/holds/").removesuffix("/release")
                if self.fail_inventory_release:
                    return httpx.Response(503, json={"detail": "Inventory down"})
                self.released_stock_holds.append(hold_id)
                return httpx.Response(
                    200,
                    json={"hold_id": hold_id, "order_id": "order", "status": "RELEASED"},
                )
            return httpx.Response(200, json=[])

        return httpx.MockTransport(_handler)

    def payment_transport(self) -> httpx.MockTransport:
        """Serve GET /api/v1/payments/transactions?order_id=..."""

        def _handler(request: httpx.Request) -> httpx.Response:
            oid = request.url.params.get("order_id", "")
            return httpx.Response(200, json=self.order_payments.get(oid, []))

        return httpx.MockTransport(_handler)

    def promotion_transport(self) -> httpx.MockTransport:
        """Serve POST /api/v1/voucher-holds and POST /api/v1/voucher-holds/{id}/release."""

        def _handler(request: httpx.Request) -> httpx.Response:
            path = request.url.path
            if request.method == "POST" and path == "/api/v1/voucher-holds":
                import json  # noqa: PLC0415

                payload = json.loads(request.content.decode("utf-8"))
                code = str(payload.get("voucher_code", ""))
                discount = self.vouchers.get(code)
                if discount is None:
                    return httpx.Response(
                        400,
                        json={"detail": {"code": "INVALID_VOUCHER", "message": "Voucher invalid"}},
                    )
                self.voucher_counter += 1
                return httpx.Response(
                    201,
                    json={
                        "hold_id": f"vch-hold-{self.voucher_counter}",
                        "voucher_code": code,
                        "discount_amount": str(discount),
                        "status": "HELD",
                    },
                )
            if request.method == "POST" and path.endswith("/release"):
                vid = path.removeprefix("/api/v1/voucher-holds/").removesuffix("/release")
                if self.fail_voucher_release:
                    return httpx.Response(503, json={"detail": "Promotion down"})
                self.released_voucher_holds.append(vid)
                return httpx.Response(
                    200,
                    json={"hold_id": vid, "voucher_code": "SAVE20", "status": "RELEASED"},
                )
            return httpx.Response(200, json=[])

        return httpx.MockTransport(_handler)
