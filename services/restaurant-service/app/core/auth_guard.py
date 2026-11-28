"""Authentication, 16-bit RBAC, and branch-scope authorization dependency."""

from fastapi import HTTPException, Request, status
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import has_any_permission, has_permission
from shared.security.user_claims import UserClaims

from app.core.config import settings


def get_user_auth_client() -> UserAuthClient:
    """Dependency factory returning a UserAuthClient configured for the auth service."""
    return UserAuthClient(base_url=settings.USER_AUTH_SERVICE_URL)


class AuthGuard:
    """Verifies HttpOnly cookie sessions via UserAuthClient and enforces RBAC + branch scope."""

    def __init__(self, auth_client: UserAuthClient | None = None) -> None:
        """Initialize AuthGuard with a UserAuthClient instance."""
        self.auth_client = auth_client or get_user_auth_client()

    async def verify(self, request: Request) -> UserClaims:
        """Verify session cookies against User Auth Service and return live UserClaims."""
        if not request.cookies:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "AUTH_REQUIRED", "message": "Authentication required"},
            )
        request_id = getattr(request.state, "request_id", None)
        return await self.auth_client.verify_session(
            cookies=dict(request.cookies),
            request_id=str(request_id) if request_id is not None else None,
        )

    async def require_permission(self, request: Request, required_bit: int) -> UserClaims:
        """Require authenticated user holding the exact permission bit."""
        claims = await self.verify(request)
        if not has_permission(claims.permissions_bitmask, required_bit):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "INSUFFICIENT_PERMISSION", "message": "Permission denied"},
            )
        return claims

    async def require_any_permission(
        self,
        request: Request,
        required_bits: list[int],
    ) -> UserClaims:
        """Require authenticated user holding at least one permission bit."""
        claims = await self.verify(request)
        if not has_any_permission(claims.permissions_bitmask, required_bits):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "INSUFFICIENT_PERMISSION", "message": "Permission denied"},
            )
        return claims

    @staticmethod
    def enforce_branch_scope(claims: UserClaims, branch_id: str) -> None:
        """Enforce BR-004 branch scope isolation for branch-bound staff accounts."""
        if claims.branch_id is not None and claims.branch_id != branch_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "BRANCH_SCOPE_FORBIDDEN",
                    "message": "Action is outside your assigned branch",
                },
            )
