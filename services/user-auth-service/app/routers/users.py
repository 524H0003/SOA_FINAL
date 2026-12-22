"""UserController implementing UC-003 personal profile read and customer-only edit."""

from fastapi import Depends, Request
from fastapi_controllers import get, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.user.update_user_request import UpdateUserRequest
from app.schemas.user.user_response import UserResponse
from app.services.auth.session_auth_service import SessionAuthService
from app.services.user.user_service import UserService


@router(prefix="/api/v1/users")
class UserController:
    """Profile endpoints at /api/v1/users/me (UC-003)."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize UserController with database-bound services."""
        self.user_service = UserService(db)
        self.auth_service = SessionAuthService(db)

    @get(
        "/me",
        response_model=UserResponse,
        summary="Get Current User Profile (UC-003)",
    )
    async def get_me(self, request: Request) -> UserResponse:
        """Return the authenticated user's profile, branch_id, and live 16-bit RBAC bitmask."""
        user, _, _ = self.auth_service.authenticate_request(request)
        return UserResponse.model_validate(user)

    @put(
        "/me",
        response_model=UserResponse,
        summary="Update Customer Profile (UC-003)",
    )
    async def update_me(self, body: UpdateUserRequest, request: Request) -> UserResponse:
        """Allow CUSTOMER to update full_name, phone, and date_of_birth; return 403 for staff."""
        user, _, _ = self.auth_service.authenticate_request(request)
        updated = self.user_service.update_customer_profile(user, body)
        return UserResponse.model_validate(updated)
