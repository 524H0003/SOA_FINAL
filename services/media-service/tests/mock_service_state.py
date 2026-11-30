"""Stateful httpx.MockTransport harness for media-service auth tests."""

import httpx

from shared.security.user_claims import UserClaims


def _extract_cookie(cookie_header: str, name: str) -> str | None:
    """Extract a cookie value by name from a raw Cookie HTTP header."""
    for part in cookie_header.split(";"):
        key, sep, value = part.strip().partition("=")
        if sep and key == name:
            return value
    return None


class MockServiceState:
    """Mutable token registry backing the mocked User Auth Service transport."""

    def __init__(self) -> None:
        """Initialize an empty token registry."""
        self.tokens: dict[str, UserClaims] = {}

    def register_token(
        self,
        token: str,
        *,
        role_name: str,
        permissions_bitmask: int,
        branch_id: str | None = None,
        sub: str = "staff-user-1",
    ) -> dict[str, str]:
        """Register an access_token cookie value mapped to UserClaims."""
        self.tokens[token] = UserClaims(
            sub=sub,
            email=f"{token}@hotpot.local",
            role_name=role_name,
            permissions_bitmask=permissions_bitmask,
            branch_id=branch_id,
            exp=4_102_444_800,
        )
        return {"access_token": token}

    def auth_transport(self) -> httpx.MockTransport:
        """Build MockTransport serving GET /api/v1/auth/verify."""

        def _handler(request: httpx.Request) -> httpx.Response:
            token = _extract_cookie(request.headers.get("cookie", ""), "access_token")
            if token is None or token not in self.tokens:
                return httpx.Response(
                    401,
                    json={"detail": {"code": "INVALID_TOKEN", "message": "Invalid session"}},
                )
            return httpx.Response(200, json=self.tokens[token].model_dump())

        return httpx.MockTransport(_handler)
