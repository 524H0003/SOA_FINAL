"""AdminController implementing UC-004 staff management and UC-005 16-bit RBAC."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.auth.session_response import SessionResponse
from app.schemas.role.assign_role_request import AssignRoleRequest
from app.schemas.role.permission_catalog_response import PermissionCatalogResponse
from app.schemas.role.role_create_request import RoleCreateRequest
from app.schemas.role.role_response import RoleResponse
from app.schemas.role.update_role_request import UpdateRoleRequest
from app.schemas.user.admin_create_user_request import AdminCreateUserRequest
from app.schemas.user.admin_update_user_request import AdminUpdateUserRequest
from app.schemas.user.user_list_response import UserListResponse
from app.schemas.user.user_response import UserResponse
from app.services.auth.session_auth_service import SessionAuthService
from app.services.user.admin_user_service import AdminUserService
from app.services.user.role_service import RoleService
from app.services.user.session_service import SessionService
from app.services.user.user_service import UserService


@router(prefix="/api/v1/admin")
class AdminController:
    """IT_ADMIN controller guarded by live DB session verification and USER_WRITE bit."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize AdminController with database-bound services."""
        self.auth_service = SessionAuthService(db)
        self.user_service = UserService(db)
        self.admin_user_service = AdminUserService(db)
        self.role_service = RoleService(db)
        self.session_service = SessionService(db)

    @get(
        "/permissions/catalog",
        response_model=PermissionCatalogResponse,
        summary="Get 16-bit RBAC Permission Catalog (UC-005)",
    )
    async def get_permissions_catalog(self, request: Request) -> PermissionCatalogResponse:
        """Return all 16-bit permission bits and active roles."""
        self.auth_service.require_admin(request)
        return self.role_service.get_permissions_catalog()

    @get(
        "/users",
        response_model=list[UserListResponse],
        summary="List Staff & User Accounts (UC-004)",
    )
    async def list_users(
        self,
        request: Request,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
        role_name: str | None = Query(None),
        status_filter: str | None = Query(None, alias="status"),
        branch_id: str | None = Query(None),
        q: str | None = Query(None),
    ) -> list[UserListResponse]:
        """List non-deleted users with SQL-level filtering and pagination."""
        self.auth_service.require_admin(request)
        users = self.user_service.list_users(
            skip=skip,
            limit=limit,
            role_name=role_name,
            status_filter=status_filter,
            branch_id=branch_id,
            search=q,
        )
        return [
            UserListResponse(
                user_id=user.id,
                email=user.email,
                phone=user.phone,
                full_name=user.full_name,
                branch_id=user.branch_id,
                role_name=user.role_name,
                status=user.status.value,
                is_active=user.is_active,
                permissions_bitmask=user.permissions_bitmask,
                created_at=user.created_at.isoformat(),
            )
            for user in users
        ]

    @post(
        "/users",
        response_model=UserResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Staff Account (UC-004)",
    )
    async def create_user(self, body: AdminCreateUserRequest, request: Request) -> UserResponse:
        """Provision a branch-scoped staff account with audit trail."""
        actor, _, _ = self.auth_service.require_admin(request)
        user = self.admin_user_service.create_staff_user(body, actor_user_id=actor.id)
        return UserResponse.model_validate(user)

    @get(
        "/users/{user_id}",
        response_model=UserResponse,
        summary="Get User by ID (UC-004)",
    )
    async def get_user(self, user_id: str, request: Request) -> UserResponse:
        """Return a non-deleted user by UUID."""
        self.auth_service.require_admin(request)
        user = self.user_service.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "USER_NOT_FOUND", "message": "User not found"},
            )
        return UserResponse.model_validate(user)

    @patch(
        "/users/{user_id}",
        response_model=UserResponse,
        summary="Update or Suspend/Reactivate User (UC-004)",
    )
    async def update_user(
        self,
        user_id: str,
        body: AdminUpdateUserRequest,
        request: Request,
    ) -> UserResponse:
        """Update staff details, branch assignment, or ACTIVE/SUSPENDED status."""
        actor, _, _ = self.auth_service.require_admin(request)
        user = self.admin_user_service.update_user(
            user_id=user_id,
            data=body,
            actor_user_id=actor.id,
        )
        return UserResponse.model_validate(user)

    @delete(
        "/users/{user_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete User (UC-004)",
    )
    async def delete_user(self, user_id: str, request: Request) -> None:
        """Soft-delete a user while preventing self-delete and last IT_ADMIN deletion."""
        actor, _, _ = self.auth_service.require_admin(request)
        self.admin_user_service.soft_delete_user(user_id=user_id, actor_user_id=actor.id)

    @post(
        "/users/{user_id}/role",
        response_model=UserResponse,
        summary="Assign Role to User (UC-005)",
    )
    async def assign_role(
        self,
        user_id: str,
        body: AssignRoleRequest,
        request: Request,
    ) -> UserResponse:
        """Assign or revoke a user's 16-bit RBAC role with immediate live session effect."""
        actor, _, claims = self.auth_service.require_admin(request)
        user = self.admin_user_service.assign_role(
            user_id=user_id,
            role_name=body.role_name,
            actor_user_id=actor.id,
            actor_bitmask=claims.permissions_bitmask,
            reason=body.reason,
        )
        return UserResponse.model_validate(user)

    @get(
        "/roles",
        response_model=list[RoleResponse],
        summary="List All Roles",
    )
    async def list_roles(self, request: Request) -> list[RoleResponse]:
        """List all configured RBAC roles."""
        self.auth_service.require_admin(request)
        return [RoleResponse.model_validate(r) for r in self.role_service.get_all_roles()]

    @post(
        "/roles",
        response_model=RoleResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Role",
    )
    async def create_role(self, body: RoleCreateRequest, request: Request) -> RoleResponse:
        """Define a new 16-bit RBAC role."""
        self.auth_service.require_admin(request)
        role = self.role_service.create_role(
            role_name=body.role_name,
            role_bitmask=body.role_bitmask,
            description=body.description,
        )
        return RoleResponse.model_validate(role)

    @patch(
        "/roles/{role_name}",
        response_model=RoleResponse,
        summary="Update Role Bitmask",
    )
    async def update_role(
        self,
        role_name: str,
        body: UpdateRoleRequest,
        request: Request,
    ) -> RoleResponse:
        """Update a role's 16-bit permission bitmask."""
        self.auth_service.require_admin(request)
        role = self.role_service.update_role(
            role_name=role_name,
            role_bitmask=body.role_bitmask,
            description=body.description,
        )
        return RoleResponse.model_validate(role)

    @delete(
        "/roles/{role_name}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Delete Unused Role",
    )
    async def delete_role(self, role_name: str, request: Request) -> None:
        """Delete a role when no non-deleted users hold it."""
        self.auth_service.require_admin(request)
        self.role_service.delete_role(role_name)

    @get(
        "/users/{user_id}/sessions",
        response_model=list[SessionResponse],
        summary="List User Sessions",
    )
    async def list_user_sessions(self, user_id: str, request: Request) -> list[SessionResponse]:
        """List all sessions for a target user."""
        self.auth_service.require_admin(request)
        user = self.user_service.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "USER_NOT_FOUND", "message": "User not found"},
            )
        sessions = self.session_service.list_user_sessions(user_id)
        return [
            SessionResponse(
                session_id=s.id,
                user_id=s.user_id,
                created_at=s.created_at.isoformat(),
                last_seen_at=s.last_seen_at.isoformat(),
                expires_at=s.expires_at.isoformat(),
                revoked_at=s.revoked_at.isoformat() if s.revoked_at else None,
                revoked_reason=s.revoked_reason,
                user_agent=s.user_agent,
                ip_address=s.ip_address,
            )
            for s in sessions
        ]

    @delete(
        "/sessions/{session_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Revoke User Session",
    )
    async def revoke_session(self, session_id: str, request: Request) -> None:
        """Revoke a specific active session."""
        actor, _, _ = self.auth_service.require_admin(request)
        revoked = self.session_service.revoke_session(
            session_id,
            reason=f"Revoked by admin {actor.id}",
        )
        if not revoked:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "SESSION_NOT_FOUND", "message": "Session not found"},
            )
