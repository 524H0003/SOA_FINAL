"""AuthGuard enforcing HttpOnly cookie introspection, RBAC bitmask, and branch scope."""

from fastapi import HTTPException, Request, status
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import has_any_permission, has_permission
from shared.security.user_claims import UserClaims

from app.core.config import settings


def get_user_auth_client() -> UserAuthClient:
    """Dependency factory returning a UserAuthClient pointed at USER_AUTH_SERVICE_URL."""
    return UserAuthClient(base_url=settings.USER_AUTH_SERVICE_URL)


class AuthGuard:
    """Reusable RBAC and branch-isolation guard backed by User Auth introspection."""

    def __init__(self, auth_client: UserAuthClient) -> None:
        """Initialize AuthGuard with a UserAuthClient instance."""
        self.auth_client = auth_client

    async def get_optional_claims(self, request: Request) -> UserClaims | None:
        """Return verified UserClaims when an access_token cookie is present, else None."""
        access_token = request.cookies.get("access_token")
        if not access_token:
            return None
        request_id = getattr(request.state, "request_id", None)
        return await self.auth_client.verify_session(
            cookies={"access_token": access_token},
            request_id=str(request_id) if request_id is not None else None,
        )

    async def require_authenticated(self, request: Request) -> UserClaims:
        """Verify HttpOnly access_token cookie or raise 401 Unauthorized."""
        claims = await self.get_optional_claims(request)
        if claims is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "UNAUTHORIZED", "message": "Authentication required"},
            )
        return claims

    async def require_permission(self, request: Request, required_bit: int) -> UserClaims:
        """Verify caller holds required_bit or raise 403 Forbidden."""
        claims = await self.require_authenticated(request)
        if not has_permission(claims.permissions_bitmask, required_bit):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "Insufficient permissions"},
            )
        return claims

    async def require_any_permission(
        self,
        request: Request,
        required_bits: list[int],
    ) -> UserClaims:
        """Verify caller holds at least one bit in required_bits or raise 403 Forbidden."""
        claims = await self.require_authenticated(request)
        if not has_any_permission(claims.permissions_bitmask, required_bits):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "Insufficient permissions"},
            )
        return claims

    @staticmethod
    def enforce_branch_scope(claims: UserClaims, branch_id: str | None) -> None:
        """Reject cross-branch access when caller is bound to a specific branch."""
        if claims.branch_id is not None and branch_id is not None and claims.branch_id != branch_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "BRANCH_SCOPE_VIOLATION",
                    "message": "Operation outside assigned branch scope",
                },
            )
