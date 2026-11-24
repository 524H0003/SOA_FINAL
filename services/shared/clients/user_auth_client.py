"""User Auth Service client for inter-service communication."""

from uuid import UUID

from shared.clients.base import BaseClient
from shared.security.bitmask import UserClaims


class UserAuthClient(BaseClient[UserClaims]):
    """Client for User Auth Service."""

    def __init__(self, base_url: str | None = None) -> None:
        """Initialize the user auth client."""
        super().__init__(
            base_url=base_url or "http://user-auth-service:80",
            service_name="user-auth-service",
        )

    async def get_user_claims(self, user_id: UUID) -> UserClaims:
        """Get user claims including role and permissions."""
        response = await self.get(f"/api/v1/users/{user_id}/claims")
        response.raise_for_status()
        return UserClaims.model_validate(response.json())

    async def validate_token(self, token: str) -> UserClaims:
        """Validate a session token and return user claims."""
        response = await self.post("/api/v1/auth/validate", json={"token": token})
        response.raise_for_status()
        return UserClaims.model_validate(response.json())
