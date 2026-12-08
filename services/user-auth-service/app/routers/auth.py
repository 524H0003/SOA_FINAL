"""AuthController implementing UC-001, UC-002, and internal cookie session verification."""

from fastapi import Depends, HTTPException, Request, Response, status
from fastapi_controllers import get, post, router
from shared.security.user_claims import UserClaims
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.helpers.rate_limiter import auth_rate_limiter
from app.models.user_status import UserStatus
from app.schemas.auth.session_status_response import SessionStatusResponse
from app.schemas.user.user_response import UserResponse
from app.schemas.user.users import LoginRequest
from app.services.auth.session_auth_service import SessionAuthService
from app.services.security.security_service import SecurityService
from app.services.user.session_service import SessionService
from app.services.user.user_service import UserService


def _client_key(request: Request, identifier: str = "") -> str:
    """Build rate-limit key combining client IP and optional account identifier."""
    host = request.client.host if request.client else "unknown"
    return f"{host}:{identifier.lower()}"


@router(prefix="/api/v1/auth")
class AuthController:
    """Authentication endpoints for login, refresh, logout, and verify."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize AuthController with database-bound services."""
        self.user_service = UserService(db)
        self.session_service = SessionService(db)
        self.auth_service = SessionAuthService(db)

    @post(
        "/login",
        response_model=UserResponse,
        status_code=status.HTTP_200_OK,
        summary="Login with Email or Phone (UC-001)",
    )
    async def login(
        self,
        body: LoginRequest,
        response: Response,
        request: Request,
    ) -> UserResponse:
        """Authenticate customer or staff and issue HttpOnly session cookies."""
        identifier = str(body.email or body.phone or "")
        auth_rate_limiter.check("login", _client_key(request, identifier))

        user = self.user_service.authenticate_user(body)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "code": "INVALID_CREDENTIALS",
                    "message": "Invalid email/phone or password",
                },
            )

        refresh_token = SecurityService.create_refresh_token()
        session = self.session_service.create_session(
            user_id=user.id,
            refresh_token=refresh_token,
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
        )
        token_payload = SecurityService.build_token_payload(
            user_id=user.id,
            email=user.email,
            role_name=user.role_name,
            permissions_bitmask=user.permissions_bitmask,
            session_id=session.id,
            branch_id=user.branch_id,
        )
        access_token = SecurityService.create_access_token(token_payload)
        SecurityService.set_auth_cookies(response, access_token, refresh_token)
        return UserResponse.model_validate(user)

    @post(
        "/refresh",
        response_model=UserResponse,
        status_code=status.HTTP_200_OK,
        summary="Rotate Refresh Cookie (UC-001/UC-002)",
    )
    async def refresh(self, request: Request, response: Response) -> UserResponse:
        """Rotate HttpOnly refresh cookie; revoke all sessions if token reuse is detected."""
        auth_rate_limiter.check("refresh", _client_key(request))
        refresh_token = request.cookies.get("refresh_token")
        if not refresh_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "REFRESH_REQUIRED", "message": "Refresh token required"},
            )

        session = self.session_service.get_by_refresh_token(refresh_token, include_revoked=True)
        if session is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "INVALID_REFRESH", "message": "Invalid or expired refresh token"},
            )
        if session.revoked_at is not None:
            self.session_service.revoke_all_sessions(
                session.user_id,
                reason="Refresh token reuse detected",
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "code": "TOKEN_REUSE_DETECTED",
                    "message": "Token reuse detected, all sessions revoked",
                },
            )
        if not session.is_active():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "SESSION_EXPIRED", "message": "Refresh session expired"},
            )
        if session.is_inactive(settings.SESSION_INACTIVITY_MINUTES):
            self.session_service.revoke_session(session.id, reason="Inactivity timeout")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "SESSION_INACTIVE", "message": "Session expired due to inactivity"},
            )

        user = self.user_service.get_by_id(session.user_id)
        if user is None or user.status != UserStatus.ACTIVE or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "USER_INACTIVE", "message": "User not found or inactive"},
            )

        self.session_service.revoke_session(session.id, reason="Token rotated")
        new_refresh_token = SecurityService.create_refresh_token()
        new_session = self.session_service.create_session(
            user_id=user.id,
            refresh_token=new_refresh_token,
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
        )
        token_payload = SecurityService.build_token_payload(
            user_id=user.id,
            email=user.email,
            role_name=user.role_name,
            permissions_bitmask=user.permissions_bitmask,
            session_id=new_session.id,
            branch_id=user.branch_id,
        )
        access_token = SecurityService.create_access_token(token_payload)
        SecurityService.set_auth_cookies(response, access_token, new_refresh_token)
        return UserResponse.model_validate(user)

    @post(
        "/logout",
        status_code=status.HTTP_200_OK,
        summary="Logout Current Session (UC-002)",
    )
    async def logout(self, request: Request, response: Response) -> dict[str, str]:
        """Idempotently revoke the active session and clear authentication cookies."""
        refresh_token = request.cookies.get("refresh_token")
        revoked = False
        if refresh_token:
            session = self.session_service.get_by_refresh_token(refresh_token, include_revoked=True)
            if session is not None:
                self.session_service.revoke_session(session.id, reason="User logout")
                revoked = True

        if not revoked:
            access_token = request.cookies.get("access_token")
            if access_token:
                payload = SecurityService.decode_access_token(access_token)
                session_id = payload.get("session_id") if payload else None
                if isinstance(session_id, str):
                    self.session_service.revoke_session(session_id, reason="User logout")

        SecurityService.clear_auth_cookies(response)
        return {"message": "Logged out successfully"}

    @get(
        "/session-status",
        response_model=SessionStatusResponse,
        status_code=status.HTTP_200_OK,
        summary="Inspect Current Session Status (Public)",
    )
    async def session_status(self, request: Request) -> SessionStatusResponse:
        """Return non-sensitive session status so anonymous pages avoid protected probes."""
        resolved = self.auth_service.get_optional_session(request)
        if resolved is None:
            return SessionStatusResponse(authenticated=False)
        user, claims = resolved
        return SessionStatusResponse(
            authenticated=True,
            user_id=user.id,
            email=user.email,
            full_name=user.full_name,
            phone=user.phone,
            role_name=claims.role_name,
            permissions_bitmask=claims.permissions_bitmask,
            branch_id=claims.branch_id,
        )

    @get(
        "/verify",
        response_model=UserClaims,
        status_code=status.HTTP_200_OK,
        summary="Verify Active Cookie Session (Internal & Gateway)",
    )
    async def verify_session(self, request: Request) -> UserClaims:
        """Verify HttpOnly cookies against live DB state and return 16-bit RBAC claims."""
        _, _, claims = self.auth_service.authenticate_request(request)
        return claims
