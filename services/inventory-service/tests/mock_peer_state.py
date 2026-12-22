"""Stateful httpx.MockTransport harness for Auth, Restaurant, and Payment peers."""

import httpx
from shared.security.user_claims import UserClaims


def _extract_cookie(cookie_header: str, name: str) -> str | None:
    """Extract a named cookie value from a raw Cookie header."""
    for part in cookie_header.split(";"):
        key, sep, value = part.strip().partition("=")
        if sep and key == name:
            return value
    return None


class MockPeerState:
    """Mutable state backing MockTransport responders for Auth, Restaurant, and Payment."""

    def __init__(self) -> None:
        """Initialize empty registries for tokens, branches, menu items, and payments."""
        self.tokens: dict[str, UserClaims] = {}
        self.branches: dict[str, dict[str, object]] = {}
        self.menu_items: dict[str, dict[str, object]] = {}
        self.order_payments: dict[str, list[dict[str, str]]] = {}

    def register_token(
        self,
        token: str,
        *,
        role_name: str,
        permissions_bitmask: int,
        branch_id: str | None = None,
        sub: str = "staff-1",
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
        """Build MockTransport serving GET /api/v1/auth/verify."""

        def _handler(request: httpx.Request) -> httpx.Response:
            token = _extract_cookie(request.headers.get("cookie", ""), "access_token")
            if token is None or token not in self.tokens:
                return httpx.Response(
                    401,
                    json={
                        "detail": {
                            "code": "INVALID_TOKEN",
                            "message": "Invalid session",
                        }
                    },
                )
            return httpx.Response(200, json=self.tokens[token].model_dump())

        return httpx.MockTransport(_handler)

    def restaurant_transport(self) -> httpx.MockTransport:
        """Build MockTransport serving /api/v1/branches/{id} and /api/v1/menu-items/{id}."""

        def _handler(request: httpx.Request) -> httpx.Response:
            path = request.url.path
            if path.startswith("/api/v1/branches/"):
                branch_id = path.removeprefix("/api/v1/branches/")
                branch = self.branches.get(branch_id)
                if branch is None:
                    return httpx.Response(404, json={"detail": "Branch not found"})
                return httpx.Response(200, json=branch)
            if path.startswith("/api/v1/menu-items/"):
                item_id = path.removeprefix("/api/v1/menu-items/")
                item = self.menu_items.get(item_id)
                if item is None:
                    return httpx.Response(404, json={"detail": "Menu item not found"})
                return httpx.Response(200, json=item)
            return httpx.Response(404, json={"detail": "Not found"})

        return httpx.MockTransport(_handler)

    def payment_transport(self) -> httpx.MockTransport:
        """Build MockTransport serving GET /api/v1/payments/transactions?order_id=..."""

        def _handler(request: httpx.Request) -> httpx.Response:
            order_id = request.url.params.get("order_id", "")
            return httpx.Response(200, json=self.order_payments.get(order_id, []))

        return httpx.MockTransport(_handler)
