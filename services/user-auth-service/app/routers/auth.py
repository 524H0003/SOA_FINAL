"""Authentication router providing login, session, and token validation."""

from fastapi import Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post, put

from app.core.database import get_db
from app.schemas.users import (
    LoginRequest,
    UserResponse,
    ErrorResponse,
    UpdateUserRequest,
)
from app.services.UserService import get_user_service
from app.services.SecurityService import SecurityService

@router(prefix="/api/v1/auth")
class AuthController:
    def __init__(self, db: Session = Depends(get_db)):
        self.userService = get_user_service(db)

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
    ):
        """
        Authenticates user with username or email and password.
        Returns access_token cookie.
        """
        user = self.userService.authenticate_user(body)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password",
            )
        access_token_expires = timedelta(
            minutes=60
        )
        access_token = SecurityService.create_access_token(
            data={"sub": user.user_id, "email": user.email},
            expires_delta=access_token_expires,
        )
        response.set_cookie(
            "access_token",
            access_token,
            httponly=True,
            secure=False,
            samesite="lax",
            max_age=60 * 60,
        )
        return user