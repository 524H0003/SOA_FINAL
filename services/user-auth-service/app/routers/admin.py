"""Admin router for user and role management."""

from typing import Annotated

from fastapi import Body, Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.session import UserSession
from app.schemas.auth.session_response import SessionResponse
from app.schemas.common.error_response import ErrorResponse
from app.schemas.role.assign_role_request import AssignRoleRequest
from app.schemas.role.role_create_request import RoleCreateRequest
from app.schemas.role.role_response import RoleResponse
from app.schemas.role.update_role_request import UpdateRoleRequest
from app.schemas.user.update_user_status_request import UpdateUserStatusRequest
from app.schemas.user.user_list_response import UserListResponse
from app.schemas.user.user_response import UserResponse
from app.services.security.SecurityService import SecurityService
from app.services.user.UserService import get_user_service


def require_admin(request: Request, db: Session = Depends(get_db)) -> dict[str, object]:
    """Dependency to require admin (IT_ADMIN) role."""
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

    permissions_bitmask: int = int(str(payload.get("permissions_bitmask", 0)))
    # Check for USER_WRITE permission (IT_ADMIN has it)
    if not (permissions_bitmask & 2):  # USER_WRITE = 1 << 1 = 2
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )

    return payload


@router(prefix="/api/v1/admin", dependencies=[Depends(require_admin)])
class AdminController:
    """Admin controller for user and role management."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize AdminController."""
        self.userService = get_user_service(db)

    # User management
    @get(
        "/users",
        response_model=list[UserListResponse],
        summary="List All Users",
    )
    async def list_users(
        self,
        skip: int = Query(0, ge=0),
        limit: int = Query(100, ge=1, le=1000),
        role_name: str | None = Query(None),
        status_filter: str | None = Query(None, alias="status"),
    ) -> list[UserListResponse]:
        """List all users with optional filters."""
        users = self.userService.get_all(skip=skip, limit=limit)

        # Apply filters
        if role_name:
            users = [u for u in users if u.role_name == role_name]
        if status_filter:
            users = [u for u in users if u.status.value == status_filter]

        return [
            UserListResponse(
                user_id=u.id,
                email=u.email,
                name=u.name,
                role_name=u.role_name or "CUSTOMER",
                status=u.status.value if u.status else "active",
                created_at=u.created_at.isoformat() if u.created_at else "",
            )
            for u in users
        ]

    @get(
        "/users/{user_id}",
        response_model=UserResponse,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        },
        summary="Get User by ID",
    )
    async def get_user(self, user_id: str) -> UserResponse:
        """Get user by ID."""
        user = self.userService.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )
        return UserResponse.model_validate(user)

    @put(
        "/users/{user_id}/role",
        response_model=UserResponse,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
            status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        },
        summary="Assign Role to User",
    )
    async def assign_role(
        self, user_id: str, body: AssignRoleRequest, request: Request
    ) -> UserResponse:
        """Assign role to user (admin only)."""
        admin_payload = require_admin(request, self.userService.db)
        admin_user_id = str(admin_payload.get("sub", ""))

        try:
            user = self.userService.update_role(user_id, body.role_name, admin_user_id)
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="User not found",
                )
            return UserResponse.model_validate(user)
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e),
            ) from None

    @put(
        "/users/{user_id}/status",
        response_model=UserResponse,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
            status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        },
        summary="Update User Status",
    )
    async def update_user_status(
        self, user_id: str, request: Request, body: Annotated[UpdateUserStatusRequest, Body(...)]
    ) -> UserResponse:
        """Update user status (admin only)."""
        admin_payload = require_admin(request, self.userService.db)
        admin_user_id = str(admin_payload.get("sub", ""))

        user = self.userService.update_status(user_id, body.user_status, admin_user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )
        return UserResponse.model_validate(user)

    @delete(
        "/users/{user_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        },
        summary="Delete User (Soft Delete)",
    )
    async def delete_user(self, user_id: str) -> None:
        """Soft delete user (admin only)."""
        success = self.userService.delete(user_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

    # Role management
    @get(
        "/roles",
        response_model=list[RoleResponse],
        summary="List All Roles",
    )
    async def list_roles(self) -> list[RoleResponse]:
        """List all roles."""
        roles = self.userService.get_all_roles()
        return [
            RoleResponse(
                role_name=r.role_name,
                role_bitmask=r.role_bitmask,
                description=r.description,
            )
            for r in roles
        ]

    @post(
        "/roles",
        response_model=RoleResponse,
        status_code=status.HTTP_201_CREATED,
        responses={
            status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        },
        summary="Create Role",
    )
    async def create_role(self, body: RoleCreateRequest) -> RoleResponse:
        """Create a new role."""
        try:
            role = self.userService.create_role(body.role_name, body.role_bitmask, body.description)
            return RoleResponse(
                role_name=role.role_name,
                role_bitmask=role.role_bitmask,
                description=role.description,
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e),
            ) from None

    @put(
        "/roles/{role_name}",
        response_model=RoleResponse,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        },
        summary="Update Role Bitmask",
    )
    async def update_role(self, role_name: str, body: UpdateRoleRequest) -> RoleResponse:
        """Update role bitmask."""
        role = self.userService.update_role_bitmask(role_name, body.role_bitmask)
        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Role not found",
            )
        return RoleResponse(
            role_name=role.role_name,
            role_bitmask=role.role_bitmask,
            description=role.description,
        )

    @delete(
        "/roles/{role_name}",
        status_code=status.HTTP_204_NO_CONTENT,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
            status.HTTP_400_BAD_REQUEST: {"model": ErrorResponse},
        },
        summary="Delete Role",
    )
    async def delete_role(self, role_name: str) -> None:
        """Delete a role (if no users assigned)."""
        try:
            success = self.userService.delete_role(role_name)
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Role not found",
                )
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(e),
            ) from None

    # Session management
    @get(
        "/users/{user_id}/sessions",
        response_model=list[SessionResponse],
        summary="List User Sessions",
    )
    async def list_user_sessions(self, user_id: str) -> list[SessionResponse]:
        """List all sessions for a user."""
        user = self.userService.get_by_id(user_id)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found",
            )

        sessions = (
            self.userService.db.query(UserSession).filter(UserSession.user_id == user_id).all()
        )

        return [
            SessionResponse(
                session_id=s.id,
                user_id=s.user_id,
                created_at=s.created_at.isoformat() if s.created_at else "",
                last_seen=s.last_seen.isoformat() if s.last_seen else "",
                refresh_expires_at=s.refresh_expires_at.isoformat() if s.refresh_expires_at else "",
                revoked_at=s.revoked_at.isoformat() if s.revoked_at else None,
                user_agent=s.user_agent,
                ip_address=s.ip_address,
            )
            for s in sessions
        ]

    @delete(
        "/sessions/{session_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        responses={
            status.HTTP_404_NOT_FOUND: {"model": ErrorResponse},
        },
        summary="Revoke Session",
    )
    async def revoke_session(self, session_id: str) -> None:
        """Revoke a specific session."""
        success = self.userService.revoke_session(session_id, "Admin revoked")
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Session not found",
            )
