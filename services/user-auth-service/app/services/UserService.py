"""Database CRUD operations for User & Auth service."""

from typing import Optional
from sqlalchemy.orm import Session
from app.models.user import User
from app.schemas.users import CreateUserRequest, LoginRequest
from app.services.SecurityService import SecurityService


class UserService:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, user_id: str) -> Optional[User]:
        """Retrieve user by user_id."""
        return self.db.query(User).filter(User.user_id == user_id).first()

    def get_by_email(self, email: str) -> Optional[User]:
        """Retrieve user by email."""
        return self.db.query(User).filter(User.email == email).first()

    def get_by_phone(self, phone: str) -> Optional[User]:
        """Retrieve user by phone."""
        return self.db.query(User).filter(User.phone == phone).first()

    def authenticate_user(self, input: LoginRequest) -> Optional[User]:
        """Authenticates user with email/phone and password."""
        user = None
        if input.email:
            user = self.get_by_email(input.email)
        elif input.phone:
            user = self.get_by_phone(input.phone)

        if not user:
            return None
        if not SecurityService.verify_password(input.password, user.password_hash):
            return None
        return user

    def create(self, data: CreateUserRequest) -> User:
        """Create a new user with hashed password."""
        hashed_pwd = SecurityService.hash_password(data.password)
        user = User(
            email=data.email,
            phone=data.phone,
            password_hash=hashed_pwd,
            name=data.name,
            date_of_birth=data.date_of_birth,
            permissions_bitmask=0,  # Default no permissions
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user


def get_user_service(db: Session) -> UserService:
    """Dependency to get UserService instance."""
    return UserService(db)
