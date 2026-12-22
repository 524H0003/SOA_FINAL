"""AdminUserService implementing UC-004 staff lifecycle and UC-005 RBAC assignment."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_audit_log import UserAuditLog
from app.models.user_role import UserRole
from app.models.user_status import UserStatus
from app.schemas.user.admin_create_user_request import AdminCreateUserRequest
from app.schemas.user.admin_update_user_request import AdminUpdateUserRequest
from app.services.security.security_service import SecurityService
from app.services.user.session_service import SessionService
from app.services.user.user_service import UserService


class AdminUserService:
    """IT_ADMIN operations with self-protection, last-admin protection, and audit logging."""

    def __init__(self, db: Session) -> None:
        """Initialize AdminUserService with database session and collaborators."""
        self.db = db
        self.users = UserService(db)
        self.sessions = SessionService(db)

    def _record_audit(
        self,
        *,
        actor_user_id: str,
        target_user_id: str,
        action: str,
        reason: str | None = None,
        details: dict[str, object] | None = None,
    ) -> None:
        """Stage a UserAuditLog entry in the active DB transaction."""
        self.db.add(
            UserAuditLog(
                actor_user_id=actor_user_id,
                target_user_id=target_user_id,
                action=action,
                reason=reason,
                details=details or {},
            )
        )

    def _count_active_it_admins(self, *, exclude_user_id: str | None = None) -> int:
        """Count active, non-deleted IT_ADMIN accounts to prevent admin lockout."""
        query = self.db.query(User).filter(
            User.role_name == "IT_ADMIN",
            User.status == UserStatus.ACTIVE,
            User.is_active.is_(True),
            User.is_deleted.is_(False),
        )
        if exclude_user_id is not None:
            query = query.filter(User.id != exclude_user_id)
        return query.count()

    def _validate_admin_status_change(
        self,
        *,
        user: User,
        new_status: UserStatus | None,
        actor_user_id: str,
    ) -> None:
        """Enforce status transition guards for PATCH /api/v1/admin/users/{userId}."""
        if new_status is None:
            return
        if new_status == UserStatus.DELETED:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail={
                    "code": "USE_DELETE_ENDPOINT",
                    "message": "Use DELETE /api/v1/admin/users/{userId} to soft-delete a user",
                },
            )
        if new_status != UserStatus.SUSPENDED:
            return
        if user.id == actor_user_id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "SELF_SUSPEND_FORBIDDEN", "message": "Cannot suspend self"},
            )
        if (
            user.role_name == "IT_ADMIN"
            and self._count_active_it_admins(exclude_user_id=user.id) == 0
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "LAST_ADMIN_PROTECTED",
                    "message": "Cannot suspend the last active IT_ADMIN account",
                },
            )

    def create_staff_user(self, data: AdminCreateUserRequest, *, actor_user_id: str) -> User:
        """Provision a staff account bound to role_name and branch_id with audit (UC-004)."""
        self.users.ensure_unique_identity(email=str(data.email), phone=data.phone)
        role = self.db.query(UserRole).filter(UserRole.role_name == data.role_name).first()
        if role is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ROLE_NOT_FOUND", "message": f"Role '{data.role_name}' not found"},
            )
        user = User(
            branch_id=data.branch_id,
            email=str(data.email).lower(),
            phone=data.phone,
            password_hash=SecurityService.hash_password(data.password),
            full_name=data.full_name,
            date_of_birth=data.date_of_birth,
            role_name=role.role_name,
            status=UserStatus.ACTIVE,
            is_active=True,
            is_deleted=False,
        )
        self.db.add(user)
        self.db.flush()
        self._record_audit(
            actor_user_id=actor_user_id,
            target_user_id=user.id,
            action="USER_CREATED",
            details={"role_name": user.role_name, "branch_id": user.branch_id},
        )
        self.db.commit()
        self.db.refresh(user)
        return user

    def update_user(
        self,
        *,
        user_id: str,
        data: AdminUpdateUserRequest,
        actor_user_id: str,
    ) -> User:
        """Update staff profile/branch/status with last-admin guard and audit (UC-004)."""
        user = self.users.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "USER_NOT_FOUND", "message": "User not found"},
            )
        self._validate_admin_status_change(
            user=user,
            new_status=data.status,
            actor_user_id=actor_user_id,
        )
        if data.phone is not None:
            self.users.ensure_unique_identity(phone=data.phone, exclude_user_id=user.id)
            user.phone = data.phone
        if data.full_name is not None:
            user.full_name = data.full_name
        if data.date_of_birth is not None:
            user.date_of_birth = data.date_of_birth
        if data.branch_id is not None:
            user.branch_id = data.branch_id
        if data.status is not None:
            user.status = data.status
            user.is_active = data.status == UserStatus.ACTIVE
        if data.password is not None:
            user.password_hash = SecurityService.hash_password(data.password)

        self._record_audit(
            actor_user_id=actor_user_id,
            target_user_id=user.id,
            action="USER_UPDATED",
            reason=data.reason,
            details={"status": user.status.value, "branch_id": user.branch_id},
        )
        self.db.commit()
        if data.status == UserStatus.SUSPENDED:
            self.sessions.revoke_all_sessions(
                user.id,
                reason=data.reason or f"Suspended by {actor_user_id}",
            )
        self.db.refresh(user)
        return user

    def soft_delete_user(self, *, user_id: str, actor_user_id: str) -> None:
        """Soft-delete user while blocking self-delete and last IT_ADMIN deletion (UC-004)."""
        user = self.users.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "USER_NOT_FOUND", "message": "User not found"},
            )
        if user.id == actor_user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "SELF_DELETE_FORBIDDEN", "message": "Cannot delete own account"},
            )
        if (
            user.role_name == "IT_ADMIN"
            and self._count_active_it_admins(exclude_user_id=user.id) == 0
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "LAST_ADMIN_PROTECTED",
                    "message": "Cannot delete the last active IT_ADMIN account",
                },
            )
        user.is_deleted = True
        user.is_active = False
        user.status = UserStatus.DELETED
        self._record_audit(
            actor_user_id=actor_user_id,
            target_user_id=user.id,
            action="USER_SOFT_DELETED",
        )
        self.db.commit()
        self.sessions.revoke_all_sessions(user.id, reason=f"Soft deleted by {actor_user_id}")

    def assign_role(
        self,
        *,
        user_id: str,
        role_name: str,
        actor_user_id: str,
        actor_bitmask: int,
        reason: str | None = None,
    ) -> User:
        """Assign or revoke role with self-escalation and last-admin protection (UC-005)."""
        user = self.users.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "USER_NOT_FOUND", "message": "User not found"},
            )
        role = self.db.query(UserRole).filter(UserRole.role_name == role_name).first()
        if role is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ROLE_NOT_FOUND", "message": f"Role '{role_name}' not found"},
            )
        if user.id == actor_user_id and (role.role_bitmask & ~actor_bitmask) != 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "SELF_PRIVILEGE_ESCALATION",
                    "message": "Cannot self-assign permissions beyond current role",
                },
            )
        if user.id == actor_user_id and user.role_name == "IT_ADMIN" and role_name != "IT_ADMIN":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "SELF_DEMOTION_PROTECTED",
                    "message": "IT_ADMIN cannot demote themselves",
                },
            )
        if (
            user.role_name == "IT_ADMIN"
            and role_name != "IT_ADMIN"
            and self._count_active_it_admins(exclude_user_id=user.id) == 0
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "LAST_ADMIN_PROTECTED",
                    "message": "Cannot demote the last active IT_ADMIN account",
                },
            )
        previous_role = user.role_name
        user.role_name = role.role_name
        self._record_audit(
            actor_user_id=actor_user_id,
            target_user_id=user.id,
            action="ROLE_ASSIGNED",
            reason=reason,
            details={"from_role": previous_role, "to_role": role.role_name},
        )
        self.db.commit()
        self.db.refresh(user)
        return user
