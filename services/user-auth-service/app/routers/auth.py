"""Authentication router providing login, session, and token validation."""

from datetime import timedelta
from fastapi import Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session
from fastapi_controllers import router, get, post, put

from app.core.database import get_db
from app.schemas.users import (
    LoginRequest,
    UserResponse,
    ErrorResponse,
)
from app.schemas.user_schemas import UserRegisterRequest
from app.services.UserService import get_user_service
from app.services.SecurityService import SecurityService


@router(prefix="/api/v1/auth")
class AuthController:
    def __init__(self, db: Session = Depends(get_db)):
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
        body: UserRegisterRequest,
    ):
        """
        Register a new user.
        """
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

        # Create user with the provided data
        from app.schemas.users import CreateUserRequest
        create_data = CreateUserRequest(
            email=body.email,
            password=body.password,
            name=body.full_name,
            phone=body.phone,
        )
        user = self.userService.create(create_data)
        return user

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
        Authenticates user with email or phone and password.
        Returns access_token cookie.
        """
        user = self.userService.authenticate_user(body)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email/phone or password",
            )
        access_token_expires = timedelta(
            minutes=60
        )
        access_token = SecurityService.create_access_token(
            data={
                "sub": user.user_id,
                "email": user.email,
                "permissions_bitmask": user.permissions_bitmask
            },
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

    @get(
        "/me",
        response_model=UserResponse,
        summary="Get Current User Info",
    )
    async def get_current_user(
        self,
        request: Request,
    ):
        """
        Get current user info from access_token cookie.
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

        user = self.userService.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        return user
