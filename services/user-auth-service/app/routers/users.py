"""User router providing CRUD operations for users."""

from fastapi import Depends, status
from fastapi_controllers import post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.user.create_user_request import CreateUserRequest
from app.schemas.user.user_response import UserResponse
from app.services.user.UserService import get_user_service


@router(prefix="/api/v1/users")
class UserController:
    """User controller for CRUD operations."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize UserController."""
        self.userService = get_user_service(db)

    @post(
        "/",
        response_model=UserResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create New User",
    )
    async def create_user(self, body: CreateUserRequest) -> UserResponse:
        """Create a new user."""
        user = self.userService.create(body)
        return UserResponse.model_validate(user)
