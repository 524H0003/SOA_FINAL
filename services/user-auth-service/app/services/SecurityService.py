"""Security service for password hashing and JWT token handling."""

import secrets
from datetime import UTC, datetime, timedelta

import jwt
from bcrypt import checkpw, gensalt, hashpw
from shared.security.bitmask import get_role_bitmask
from starlette.responses import Response

from app.core.config import settings


class SecurityService:
    """Service providing security-related operations."""

    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a password using bcrypt."""
        password_bytes = password.encode()
        salt = gensalt()
        return hashpw(password_bytes, salt).decode()

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a password against its hash."""
        return checkpw(plain_password.encode(), hashed_password.encode())

    @staticmethod
    def create_access_token(
        data: dict[str, object],
        expires_delta: timedelta | None = None,
    ) -> str:
        """Create a JWT access token."""
        to_encode = data.copy()
        if expires_delta:
            expire = datetime.now(UTC) + expires_delta
        else:
            expire = datetime.now(UTC) + timedelta(
                minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
            )
        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(
            to_encode,
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM,
        )
        return encoded_jwt

    @staticmethod
    def create_refresh_token() -> str:
        """Create a secure random refresh token."""
        return secrets.token_urlsafe(32)

    @staticmethod
    def hash_refresh_token(token: str) -> str:
        """Hash a refresh token for storage."""
        return hashpw(token.encode(), gensalt()).decode()

    @staticmethod
    def verify_refresh_token(plain_token: str, hashed_token: str) -> bool:
        """Verify a refresh token against its hash."""
        return checkpw(plain_token.encode(), hashed_token.encode())

    @staticmethod
    def decode_access_token(token: str) -> dict[str, object] | None:
        """Decode and validate a JWT access token."""
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            return payload
        except jwt.PyJWTError:
            return None

    @staticmethod
    def build_token_payload(
        user_id: str,
        email: str,
        role_name: str,
        session_id: str,
    ) -> dict[str, object]:
        """Build token payload with role-based permissions."""
        permissions_bitmask = get_role_bitmask(role_name)
        return {
            "sub": user_id,
            "email": email,
            "role_name": role_name,
            "permissions_bitmask": permissions_bitmask,
            "session_id": session_id,
        }

    @staticmethod
    def set_auth_cookies(
        response: Response,
        access_token: str,
        refresh_token: str,
    ) -> None:
        """Set authentication cookies on response."""
        # Access token cookie (short-lived)
        response.set_cookie(
            key="access_token",
            value=access_token,
            httponly=True,
            secure=settings.COOKIE_SECURE,
            samesite=settings.COOKIE_SAMESITE,
            domain=settings.COOKIE_DOMAIN,
            max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            path="/",
        )
        # Refresh token cookie (long-lived) - path covers all auth endpoints
        response.set_cookie(
            key="refresh_token",
            value=refresh_token,
            httponly=True,
            secure=settings.COOKIE_SECURE,
            samesite=settings.COOKIE_SAMESITE,
            domain=settings.COOKIE_DOMAIN,
            max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
            path="/api/v1/auth/",
        )

    @staticmethod
    def clear_auth_cookies(response: Response) -> None:
        """Clear authentication cookies."""
        response.delete_cookie(
            key="access_token",
            path="/",
            domain=settings.COOKIE_DOMAIN,
        )
        response.delete_cookie(
            key="refresh_token",
            path="/api/v1/auth/",
            domain=settings.COOKIE_DOMAIN,
        )
