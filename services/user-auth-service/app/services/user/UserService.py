"""Database CRUD operations for User & Auth service."""

from datetime import UTC, datetime, timedelta

from app.models.session import UserSession
from app.models.user import User
from app.models.user_role import UserRole
from app.models.user_status import UserStatus
from app.schemas.user.create_user_request import CreateUserRequest
from app.schemas.user.update_user_request import UpdateUserRequest
from app.schemas.user.users import LoginRequest
from app.services.security.SecurityService import SecurityService
from sqlalchemy.orm import Session


class UserService:
    """User service for database CRUD operations."""

    def __init__(self, db: Session) -> None:
        """Initialize UserService."""
        self.db = db

    # User queries
    def get_by_id(self, user_id: str) -> User | None:
        """Retrieve a user by the UUID supplied by BaseEntity."""
        return self.db.query(User).filter(User.id == user_id).first()

    def get_by_email(self, email: str) -> User | None:
        """Retrieve user by email."""
        return self.db.query(User).filter(User.email == email.lower()).first()

    def get_by_phone(self, phone: str) -> User | None:
        """Retrieve user by phone."""
        return self.db.query(User).filter(User.phone == phone).first()

    def get_all(self, skip: int = 0, limit: int = 100) -> list[User]:
        """Get all users with pagination."""
        return self.db.query(User).offset(skip).limit(limit).all()

    def get_user_with_role(self, user_id: str) -> User | None:
        """Get user with role loaded."""
        return self.db.query(User).filter(User.id == user_id).first()

    # Authentication
    def authenticate_user(self, input: LoginRequest) -> User | None:
        """Authenticates user with email/phone and password."""
        user = None
        if input.email:
            user = self.get_by_email(input.email)
        elif input.phone:
            user = self.get_by_phone(input.phone)

        if not user:
            return None
        if user.status != UserStatus.ACTIVE:
            return None
        if not SecurityService.verify_password(input.password, str(user.password_hash)):
            return None
        return user

    def create(self, data: CreateUserRequest) -> User:
        """Create a new user with hashed password."""
        hashed_pwd = SecurityService.hash_password(data.password)
        # Get default CUSTOMER role
        default_role = self.db.query(UserRole).filter(
            UserRole.role_name == "CUSTOMER").first()
        user = User(
            email=data.email.lower(),
            phone=data.phone,
            password_hash=hashed_pwd,
            name=data.name,
            date_of_birth=data.date_of_birth,
            role_name=default_role.role_name if default_role else "CUSTOMER",
            status=UserStatus.ACTIVE,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def update(self, user_id: str, data: UpdateUserRequest) -> User | None:
        """Update user profile."""
        user = self.get_by_id(user_id)
        if not user:
            return None

        if data.email is not None:
            # Check for duplicate email
            existing = self.get_by_email(data.email)
            if existing and existing.id != user_id:
                raise ValueError("Email already registered")
            user.email = data.email.lower()

        if data.phone is not None:
            # Check for duplicate phone
            existing = self.get_by_phone(data.phone)
            if existing and existing.id != user_id:
                raise ValueError("Phone number already registered")
            user.phone = data.phone

        if data.name is not None:
            user.name = data.name

        if data.date_of_birth is not None:
            user.date_of_birth = data.date_of_birth  # type: ignore[assignment]

        self.db.commit()
        self.db.refresh(user)
        return user

    def update_role(self, user_id: str, role_name: str, admin_user_id: str) -> User | None:
        """Update user role (admin only)."""
        user = self.get_by_id(user_id)
        if not user:
            return None

        role = self.db.query(UserRole).filter(
            UserRole.role_name == role_name).first()
        if not role:
            raise ValueError(f"Role {role_name} not found")

        user.role_name = role_name
        self.db.commit()
        self.db.refresh(user)

        # Revoke all existing sessions for this user (role change takes effect immediately)
        self.revoke_all_sessions(
            user_id, f"Role changed to {role_name} by admin {admin_user_id}")

        return user

    def update_status(self, user_id: str, status: UserStatus, admin_user_id: str) -> User | None:
        """Update user status (admin only)."""
        user = self.get_by_id(user_id)
        if not user:
            return None

        user.status = status
        self.db.commit()
        self.db.refresh(user)

        # Revoke all sessions if suspended
        if status == UserStatus.SUSPENDED:
            self.revoke_all_sessions(
                user_id, f"Account suspended by admin {admin_user_id}")

        return user

    def delete(self, user_id: str) -> bool:
        """Soft delete user (admin only)."""
        user = self.get_by_id(user_id)
        if not user:
            return False

        user.status = UserStatus.INACTIVE
        self.revoke_all_sessions(user_id, "Account deleted")
        self.db.commit()
        return True

    # Session management
    def create_session(
        self,
        user_id: str,
        refresh_token: str,
        user_agent: str | None = None,
        ip_address: str | None = None,
    ) -> UserSession:
        """Create a new user session."""
        refresh_expires_at = datetime.now(UTC) + timedelta(days=60)
        session = UserSession(
            user_id=user_id,
            refresh_token_hash=SecurityService.hash_refresh_token(
                refresh_token),
            refresh_expires_at=refresh_expires_at,
            last_seen=datetime.now(UTC),
            user_agent=user_agent,
            ip_address=ip_address,
        )
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def get_session_by_refresh_token(self, refresh_token: str) -> UserSession | None:
        """Find session by refresh token (with hash verification) - only active sessions."""
        sessions = (
            self.db.query(UserSession)
            .filter(
                UserSession.refresh_expires_at > datetime.now(UTC),
                UserSession.revoked_at.is_(None),
            )
            .all()
        )

        for session in sessions:
            if SecurityService.verify_refresh_token(refresh_token, str(session.refresh_token_hash)):
                return session
        return None

    def get_session_by_refresh_token_including_revoked(
        self, refresh_token: str
    ) -> UserSession | None:
        """Find session by refresh token including revoked sessions (for reuse detection)."""
        sessions = (
            self.db.query(UserSession)
            .filter(
                UserSession.refresh_expires_at > datetime.now(UTC),
            )
            .all()
        )

        for session in sessions:
            if SecurityService.verify_refresh_token(refresh_token, str(session.refresh_token_hash)):
                return session
        return None

    def update_session_activity(self, session_id: str) -> UserSession | None:
        """Update session last_seen timestamp."""
        session = self.db.query(UserSession).filter(
            UserSession.id == session_id).first()
        if session and session.is_active():
            session.last_seen = datetime.now(UTC)
            self.db.commit()
            self.db.refresh(session)
            return session
        return None

    def revoke_session(self, session_id: str, reason: str = "Logged out") -> bool:
        """Revoke a specific session."""
        session = self.db.query(UserSession).filter(
            UserSession.id == session_id).first()
        if session:
            session.revoked_at = datetime.now(UTC)
            self.db.commit()
            return True
        return False

    def revoke_all_sessions(self, user_id: str, reason: str = "Admin action") -> int:
        """Revoke all sessions for a user."""
        sessions = (
            self.db.query(UserSession)
            .filter(
                UserSession.user_id == user_id,
                UserSession.revoked_at.is_(None),
            )
            .all()
        )

        count = 0
        for session in sessions:
            session.revoked_at = datetime.now(UTC)
            count += 1

        self.db.commit()
        return count

    def cleanup_expired_sessions(self) -> int:
        """Remove expired sessions (cleanup job)."""
        now = datetime.now(UTC)
        sessions = (
            self.db.query(UserSession)
            .filter(
                UserSession.refresh_expires_at <= now,
            )
            .all()
        )

        count = 0
        for session in sessions:
            self.db.delete(session)
            count += 1

        self.db.commit()
        return count

    # Role management
    def get_role(self, role_name: str) -> UserRole | None:
        """Get role by name."""
        return self.db.query(UserRole).filter(UserRole.role_name == role_name).first()

    def get_all_roles(self) -> list[UserRole]:
        """Get all roles."""
        return self.db.query(UserRole).all()

    def create_role(
        self, role_name: str, role_bitmask: int, description: str | None = None
    ) -> UserRole:
        """Create a new role."""
        role = UserRole(
            role_name=role_name,
            role_bitmask=role_bitmask,
            description=description,
        )
        self.db.add(role)
        self.db.commit()
        self.db.refresh(role)
        return role

    def update_role_bitmask(self, role_name: str, role_bitmask: int) -> UserRole | None:
        """Update role bitmask."""
        role = self.get_role(role_name)
        if not role:
            return None

        role.role_bitmask = role_bitmask
        self.db.commit()
        self.db.refresh(role)
        return role

    def delete_role(self, role_name: str) -> bool:
        """Delete a role (if no users assigned)."""
        role = self.get_role(role_name)
        if not role:
            return False

        # Check if any users have this role
        users_with_role = self.db.query(User).filter(
            User.role_name == role_name).first()
        if users_with_role:
            raise ValueError("Cannot delete role with assigned users")

        self.db.delete(role)
        self.db.commit()
        return True


def get_user_service(db: Session) -> UserService:
    """Dependency to get UserService instance."""
    return UserService(db)
