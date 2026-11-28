"""UserService for customer registration, login authentication, queries, and profile edits."""

from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_status import UserStatus
from app.schemas.user.create_user_request import CreateUserRequest
from app.schemas.user.update_user_request import UpdateUserRequest
from app.schemas.user.users import LoginRequest
from app.services.security.security_service import SecurityService


class UserService:
    """Core user queries, authentication (UC-001), profile (UC-003), and signup (UC-006)."""

    def __init__(self, db: Session) -> None:
        """Initialize UserService with an active SQLAlchemy session."""
        self.db = db

    def ensure_unique_identity(
        self,
        *,
        email: str | None = None,
        phone: str | None = None,
        exclude_user_id: str | None = None,
    ) -> None:
        """Raise 409 Conflict if email or phone is already owned by another account."""
        if email is not None:
            existing_email = self.db.query(User).filter(User.email == email.lower()).first()
            if existing_email is not None and existing_email.id != exclude_user_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={"code": "EMAIL_EXISTS", "message": "Email already registered"},
                )
        if phone is not None:
            existing_phone = self.db.query(User).filter(User.phone == phone).first()
            if existing_phone is not None and existing_phone.id != exclude_user_id:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={"code": "PHONE_EXISTS", "message": "Phone number already registered"},
                )

    def get_by_id(self, user_id: str, *, include_deleted: bool = False) -> User | None:
        """Retrieve a user by UUID, excluding soft-deleted rows by default."""
        query = self.db.query(User).filter(User.id == user_id)
        if not include_deleted:
            query = query.filter(User.is_deleted.is_(False))
        return query.first()

    def get_by_email(self, email: str) -> User | None:
        """Retrieve a non-deleted user by normalized lowercase email."""
        return (
            self.db.query(User)
            .filter(User.email == email.lower(), User.is_deleted.is_(False))
            .first()
        )

    def get_by_phone(self, phone: str) -> User | None:
        """Retrieve a non-deleted user by normalized Vietnam phone number."""
        return self.db.query(User).filter(User.phone == phone, User.is_deleted.is_(False)).first()

    def list_users(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        role_name: str | None = None,
        status_filter: str | None = None,
        branch_id: str | None = None,
        search: str | None = None,
    ) -> list[User]:
        """List non-deleted users with SQL-level filtering and pagination."""
        query = self.db.query(User).filter(User.is_deleted.is_(False))
        if role_name:
            query = query.filter(User.role_name == role_name)
        if status_filter:
            query = query.filter(User.status == UserStatus(status_filter))
        if branch_id:
            query = query.filter(User.branch_id == branch_id)
        if search:
            pattern = f"%{search.strip()}%"
            query = query.filter(or_(User.full_name.ilike(pattern), User.email.ilike(pattern)))
        return query.order_by(User.created_at.desc()).offset(skip).limit(limit).all()

    def authenticate_user(self, credentials: LoginRequest) -> User | None:
        """Verify email/phone credentials and require ACTIVE non-deleted status (UC-001)."""
        user = (
            self.get_by_email(credentials.email)
            if credentials.email
            else self.get_by_phone(credentials.phone or "")
        )
        if user is None or user.status != UserStatus.ACTIVE or not user.is_active:
            return None
        if not SecurityService.verify_password(credentials.password, user.password_hash):
            return None
        return user

    def register_customer(self, data: CreateUserRequest) -> User:
        """Register a CUSTOMER account with branch_id=None and USER_READ bitmask (UC-006)."""
        self.ensure_unique_identity(email=str(data.email), phone=data.phone)
        user = User(
            branch_id=None,
            email=str(data.email).lower(),
            phone=data.phone,
            password_hash=SecurityService.hash_password(data.password),
            full_name=data.full_name,
            date_of_birth=data.date_of_birth,
            role_name="CUSTOMER",
            status=UserStatus.ACTIVE,
            is_active=True,
            is_deleted=False,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_customer_profile(self, user: User, data: UpdateUserRequest) -> User:
        """Allow CUSTOMER to update full_name, phone, and date_of_birth; reject staff (UC-003)."""
        if user.role_name != "CUSTOMER":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "STAFF_PROFILE_READ_ONLY",
                    "message": "Staff accounts cannot self-edit profile; contact IT_ADMIN",
                },
            )
        if data.phone is not None:
            self.ensure_unique_identity(phone=data.phone, exclude_user_id=user.id)
            user.phone = data.phone
        if data.full_name is not None:
            user.full_name = data.full_name
        if data.date_of_birth is not None:
            user.date_of_birth = data.date_of_birth
        self.db.commit()
        self.db.refresh(user)
        return user
