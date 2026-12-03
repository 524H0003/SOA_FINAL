"""Security service for bcrypt password hashing, SHA-256 session hashing, JWT, and cookies."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

import jwt
from bcrypt import checkpw, gensalt, hashpw
from starlette.responses import Response

from app.core.config import settings


class SecurityService:
    """Stateless cryptographic and HttpOnly cookie helper."""

    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a plaintext password using bcrypt."""
        return hashpw(password.encode("utf-8"), gensalt()).decode("utf-8")

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a plaintext password against its bcrypt hash."""
        return checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

    @staticmethod
    def create_refresh_token() -> str:
        """Generate a 256-bit cryptographically random refresh token."""
        return secrets.token_urlsafe(32)

    @staticmethod
    def hash_refresh_token(token: str) -> str:
        """Hash a high-entropy refresh token with SHA-256 for O(1) indexed DB lookup."""
        return hashlib.sha256(token.encode("utf-8")).hexdigest()

    @staticmethod
    def build_token_payload(
        *,
        user_id: str,
        email: str,
        role_name: str,
        permissions_bitmask: int,
        session_id: str,
        branch_id: str | None = None,
    ) -> dict[str, object]:
        """Build JWT claims carrying live DB 16-bit RBAC bitmask and branch_id."""
        return {
            "sub": user_id,
            "email": email,
            "role_name": role_name,
            "permissions_bitmask": permissions_bitmask,
            "branch_id": branch_id,
            "session_id": session_id,
        }

    @staticmethod
    def create_access_token(
        data: dict[str, object],
        expires_delta: timedelta | None = None,
    ) -> str:
        """Sign a short-lived JWT access token with explicit UTC iat and exp claims."""
        now = datetime.now(UTC)
        expire = now + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
        to_encode = data.copy()
        to_encode["iat"] = int(now.timestamp())
        to_encode["exp"] = int(expire.timestamp())
        return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    @staticmethod
    def decode_access_token(token: str) -> dict[str, object] | None:
        """Decode and verify a JWT access token; return None on any JWT error."""
        try:
            decoded: object = jwt.decode(
                token,
                settings.SECRET_KEY,
                algorithms=[settings.ALGORITHM],
            )
            if isinstance(decoded, dict):
                return {str(k): v for k, v in decoded.items()}
            return None
        except jwt.PyJWTError:
            return None

    @staticmethod
    def set_auth_cookies(
        response: Response,
        access_token: str,
        refresh_token: str,
    ) -> None:
        """Attach HttpOnly/Secure/SameSite authentication cookies."""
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
        """Expire both authentication cookies with matching security attributes."""
        response.delete_cookie(
            key="access_token",
            path="/",
            domain=settings.COOKIE_DOMAIN,
            secure=settings.COOKIE_SECURE,
            httponly=True,
            samesite=settings.COOKIE_SAMESITE,
        )
        response.delete_cookie(
            key="refresh_token",
            path="/api/v1/auth/",
            domain=settings.COOKIE_DOMAIN,
            secure=settings.COOKIE_SECURE,
            httponly=True,
            samesite=settings.COOKIE_SAMESITE,
        )
