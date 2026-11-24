"""User router providing CRUD operations for users."""

from fastapi import Depends,  status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post

from app.core.database import get_db
from app.schemas.users import UserResponse, CreateUserRequest
from app.services.UserService import get_user_service


@router(prefix="/api/v1/users")
class UserController:
    def __init__(self, db: Session = Depends(get_db)):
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
        return user
