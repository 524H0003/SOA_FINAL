"""Authentication router providing login, session, and token validation."""

from datetime import timedelta

from fastapi import Depends, HTTPException, Request, Response, status
from fastapi_controllers import get, post, put, router
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.schemas.common.error_response import ErrorResponse
from app.schemas.user.create_user_request import CreateUserRequest
from app.schemas.user.update_user_request import UpdateUserRequest
from app.schemas.user.user_response import UserResponse
from app.schemas.user.users import LoginRequest
from app.services.security.SecurityService import SecurityService
from app.services.user.UserService import get_user_service


@router(prefix="/api/v1/auth")
class AuthController:
    """Authentication controller for login, session, and token validation."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize AuthController."""
        self.userService = get_user_service(db)

    @post(
        "/register",
        response_model=UserResponse,
        status_code=status.HTTP_201_CREATED,
        responses={
            status.HTTP_400_BAD_REQUEST: {
                "model": ErrorResponse,
                "description": "User already exists",
            },
        },
        summary="User Registration",
    )
    async def register(
        self,
        body: CreateUserRequest,
    ) -> UserResponse:
        """Register a new user."""
        # Check if user already exists
        existing_user = self.userService.get_by_email(body.email)
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

        # Check if phone already exists
        if body.phone:
            existing_phone = self.userService.get_by_phone(body.phone)
            if existing_phone:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Phone number already registered",
                )

        user = self.userService.create(body)
        return UserResponse.model_validate(user)

    @post(
        "/login",
        response_model=UserResponse,
        status_code=status.HTTP_200_OK,
        responses={
            status.HTTP_401_UNAUTHORIZED: {
                "model": ErrorResponse,
                "description": "Invalid credentials",
            },
        },
        summary="User Login",
    )
    async def login(
        self,
        body: LoginRequest,
        response: Response,
        request: Request,
    ) -> UserResponse:
        """Authenticates user with email or phone and password.

        Returns access_token and refresh_token cookies.
        """
        user = self.userService.authenticate_user(body)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email/phone or password",
            )

        # Create session with refresh token
        refresh_token = SecurityService.create_refresh_token()
        session = self.userService.create_session(
            user_id=user.id,
            refresh_token=refresh_token,
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
        )

        # Create access token
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        token_payload = SecurityService.build_token_payload(
            user_id=user.id,
            email=str(user.email),
            role_name=str(user.role_name or "CUSTOMER"),
            session_id=session.id,
        )
        access_token = SecurityService.create_access_token(
            data=token_payload,
            expires_delta=access_token_expires,
        )

        # Set cookies
        SecurityService.set_auth_cookies(response, access_token, refresh_token)

        return UserResponse.model_validate(user)

    @post(
        "/refresh",
        response_model=UserResponse,
        status_code=status.HTTP_200_OK,
        responses={
            status.HTTP_401_UNAUTHORIZED: {
                "model": ErrorResponse,
                "description": "Invalid or expired refresh token",
            },
        },
        summary="Refresh Access Token",
    )
    async def refresh(
        self,
        request: Request,
        response: Response,
    ) -> UserResponse:
        """Refresh access token using refresh token cookie.

        Implements rotation: new refresh token, old one revoked.
        Detects reuse and revokes entire session chain.
        """
        refresh_token = request.cookies.get("refresh_token")
        if not refresh_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token required",
            )

        # Find session by refresh token
        session = self.userService.get_session_by_refresh_token_including_revoked(refresh_token)
        if not session:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token",
            )

        # Check for reuse (session already revoked but token still valid)
        if session.revoked_at is not None:
            # Reuse detected - revoke all sessions for this user
            self.userService.revoke_all_sessions(
                str(session.user_id), "Refresh token reuse detected"
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token reuse detected, all sessions revoked",
            )

        # Check inactivity
        if session.is_inactive(settings.SESSION_INACTIVITY_MINUTES):
            self.userService.revoke_session(session.id, "Inactivity timeout")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired due to inactivity",
            )

        # Get user
        user = self.userService.get_by_id(str(session.user_id))
        if not user or user.status != "active":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive",
            )

        # Rotate: revoke old session, create new one
        self.userService.revoke_session(session.id, "Token rotated")

        new_refresh_token = SecurityService.create_refresh_token()
        new_session = self.userService.create_session(
            user_id=str(user.id),
            refresh_token=new_refresh_token,
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
        )

        # Create new access token
        access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
        token_payload = SecurityService.build_token_payload(
            user_id=str(user.id),
            email=str(user.email),
            role_name=str(user.role_name or "CUSTOMER"),
            session_id=new_session.id,
        )
        access_token = SecurityService.create_access_token(
            data=token_payload,
            expires_delta=access_token_expires,
        )

        # Set new cookies
        SecurityService.set_auth_cookies(response, access_token, new_refresh_token)

        return UserResponse.model_validate(user)

    @post(
        "/logout",
        status_code=status.HTTP_200_OK,
        summary="User Logout",
    )
    async def logout(
        self,
        request: Request,
        response: Response,
    ) -> dict[str, str]:
        """Logout current session by revoking refresh token."""
        refresh_token = request.cookies.get("refresh_token")
        if refresh_token:
            session = self.userService.get_session_by_refresh_token_including_revoked(refresh_token)
            if session:
                self.userService.revoke_session(session.id, "User logout")

        SecurityService.clear_auth_cookies(response)
        return {"message": "Logged out successfully"}

    @get(
        "/me",
        response_model=UserResponse,
        summary="Get Current User Info",
    )
    async def get_current_user(
        self,
        request: Request,
    ) -> UserResponse:
        """Get current user info from access_token cookie.

        Returns user info including permissions_bitmask.
        """
        access_token = request.cookies.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required",
            )

        payload = SecurityService.decode_access_token(access_token)
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        user = self.userService.get_by_id(str(user_id))
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        return UserResponse.model_validate(user)

    @put(
        "/me",
        response_model=UserResponse,
        summary="Update Current User Profile",
    )
    async def update_current_user(
        self,
        body: UpdateUserRequest,
        request: Request,
    ) -> UserResponse:
        """Update current user profile."""
        access_token = request.cookies.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required",
            )

        payload = SecurityService.decode_access_token(access_token)
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )

        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token payload",
            )

        try:
            user = self.userService.update(str(user_id), body)
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found",
                )
            return UserResponse.model_validate(user)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e),
            ) from None
