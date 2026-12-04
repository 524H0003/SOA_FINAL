"""Authentication, 16-bit RBAC, and branch-scope authorization for Promotion Service."""

from app.core.config import settings

from shared.auth_error_codes import AuthErrorCodes
from shared.auth_guard_base import AuthGuardBase
from shared.clients.user_auth_client import UserAuthClient


def get_user_auth_client() -> UserAuthClient:
    """Dependency factory returning a UserAuthClient targeting USER_AUTH_SERVICE_URL."""
    return UserAuthClient(base_url=settings.USER_AUTH_SERVICE_URL)


class AuthGuard(AuthGuardBase):
    """Verifies HttpOnly cookies via UserAuthClient and enforces 16-bit RBAC + branch scope."""

    cookie_names = ("access_token",)
    allow_none_branch_id = True
    error_codes = AuthErrorCodes("alternative")

    def __init__(self, auth_client: UserAuthClient | None = None) -> None:
        """Initialize AuthGuard with UserAuthClient."""
        super().__init__(auth_client or get_user_auth_client())
