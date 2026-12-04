"""SessionAuthService verifying live DB sessions, inactivity timeout, and live 16-bit RBAC."""

from app.core.config import settings
from app.models.session import UserSession
from app.models.user import User
from app.models.user_status import UserStatus
from app.services.security.security_service import SecurityService
from app.services.user.session_service import SessionService
from app.services.user.user_service import UserService
from fastapi import HTTPException, Request, status
from sqlalchemy.orm import Session

from shared.security.bitmask import USER_READ, USER_WRITE, has_permission
from shared.security.user_claims import UserClaims


class SessionAuthService:
    """Authenticates HttpOnly cookie sessions against live DB state (BR-003/BR-004)."""

    def __init__(self, db: Session) -> None:
        """Initialize SessionAuthService with DB session."""
        self.db = db
        self.users = UserService(db)
        self.sessions = SessionService(db)

    def authenticate_request(
        self,
        request: Request,
        *,
        required_permission: int = USER_READ,
    ) -> tuple[User, UserSession, UserClaims]:
        """Validate access_token cookie, DB session, 5-min inactivity, and live RBAC bitmask."""
        access_token = request.cookies.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "AUTH_REQUIRED", "message": "Authentication required"},
            )

        payload = SecurityService.decode_access_token(access_token)
        if payload is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "INVALID_TOKEN", "message": "Invalid or expired token"},
            )

        user_id = payload.get("sub")
        session_id = payload.get("session_id")
        if not isinstance(user_id, str) or not isinstance(session_id, str):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "INVALID_TOKEN", "message": "Invalid token payload"},
            )

        session = self.sessions.get_by_id(session_id)
        if session is None or session.user_id != user_id or not session.is_active():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "SESSION_REVOKED", "message": "Session is revoked or expired"},
            )

        if session.is_inactive(settings.SESSION_INACTIVITY_MINUTES):
            self.sessions.revoke_session(session.id, reason="Inactivity timeout")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "SESSION_INACTIVE", "message": "Session expired due to inactivity"},
            )

        user = self.users.get_by_id(user_id)
        if user is None or user.status != UserStatus.ACTIVE or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "USER_INACTIVE", "message": "Account is suspended or deleted"},
            )

        self.sessions.touch_activity(session)
        live_bitmask = user.permissions_bitmask
        if required_permission and not has_permission(live_bitmask, required_permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "INSUFFICIENT_PERMISSION", "message": "Permission denied"},
            )

        raw_exp = payload.get("exp")
        raw_iat = payload.get("iat")
        claims = UserClaims(
            sub=user.id,
            email=user.email,
            role_name=user.role_name,
            permissions_bitmask=live_bitmask,
            branch_id=user.branch_id,
            session_id=session.id,
            exp=int(raw_exp) if isinstance(raw_exp, int) else 0,
            iat=int(raw_iat) if isinstance(raw_iat, int) else None,
        )
        return user, session, claims

    def get_optional_session(self, request: Request) -> tuple[User, UserClaims] | None:
        """Return the live session owner and claims, or None for anonymous/invalid cookies."""
        try:
            user, _, claims = self.authenticate_request(request, required_permission=0)
        except HTTPException:
            return None
        return user, claims

    def require_admin(self, request: Request) -> tuple[User, UserSession, UserClaims]:
        """Require an active session whose live DB role holds USER_WRITE (bit 1)."""
        return self.authenticate_request(request, required_permission=USER_WRITE)
