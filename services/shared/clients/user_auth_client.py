"""User Authentication Service client for fetching user info and permissions."""

import os
from typing import Dict, Any, Optional
from fastapi import HTTPException, status
from .base import BaseClient


class UserAuthClient(BaseClient):
    """Client for communicating with User & Auth Service."""

    def __init__(self, base_url: str = None, timeout: float = 10.0):
        if base_url is None:
            base_url = os.getenv("USER_AUTH_SERVICE_URL", "http://user-auth-service")
        super().__init__(
            base_url=base_url,
            timeout=timeout,
            service_name="User Auth Service",
        )

    def get_current_user(self, cookies: Optional[Dict[str, str]] = None) -> Dict[str, Any]:
        """Fetch current user info and permissions_bitmask via cookie authentication.

        Args:
            cookies: Dictionary containing the access_token cookie.

        Returns:
            Dict containing user info including 'permissions_bitmask'.

        Raises:
            HTTPException: If authentication fails or service is unavailable.
        """
        try:
            response = self._make_request(
                method="GET",
                url=f"{self.base_url}/api/v1/auth/me",
                cookies=cookies,
                status_4xx_handler={
                    401: status.HTTP_401_UNAUTHORIZED,
                    403: status.HTTP_403_FORBIDDEN,
                    404: status.HTTP_404_NOT_FOUND,
                },
                detail_4xx={
                    401: "Authentication required",
                    403: "Access denied",
                    404: "User not found",
                },
            )
            return response
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Failed to fetch user info: {str(e)}",
            )


def get_user_auth_client() -> UserAuthClient:
    """Dependency for getting UserAuthClient."""
    return UserAuthClient()