"""RoleService managing 16-bit RBAC lookup rows and permission catalog."""

from app.models.user import User
from app.models.user_role import UserRole
from app.schemas.role.permission_catalog_item import PermissionCatalogItem
from app.schemas.role.permission_catalog_response import PermissionCatalogResponse
from app.schemas.role.role_response import RoleResponse
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from shared.security.bitmask import (
    MAX_RBAC_BITMASK,
    MENU_MANAGE,
    PERMISSION_CATALOG,
    RECIPE_MANAGE,
    SHELF_LIFE_CONFIG,
    USER_READ,
    USER_WRITE,
    INVENTORY_PRICE_WRITE,
)


class RoleService:
    """CRUD and catalog queries for the user_role RBAC lookup table."""

    def __init__(self, db: Session) -> None:
        """Initialize RoleService with an active SQLAlchemy session."""
        self.db = db

    def get_role(self, role_name: str) -> UserRole | None:
        """Retrieve a role by exact name."""
        return self.db.query(UserRole).filter(UserRole.role_name == role_name).first()

    def get_all_roles(self) -> list[UserRole]:
        """Return all configured RBAC roles ordered by name."""
        return self.db.query(UserRole).order_by(UserRole.role_name.asc()).all()

    def get_permissions_catalog(self) -> PermissionCatalogResponse:
        """Build the 16-bit permission catalog paired with live DB roles (UC-005)."""
        items = [
            PermissionCatalogItem(
                bit=int(entry["bit"]),
                value=int(entry["value"]),
                code=str(entry["code"]),
                scope=str(entry["scope"]),
            )
            for entry in PERMISSION_CATALOG
        ]
        roles = [RoleResponse.model_validate(role) for role in self.get_all_roles()]
        return PermissionCatalogResponse(bit_width=16, permissions=items, roles=roles)

    def create_role(
        self,
        *,
        role_name: str,
        role_bitmask: int,
        description: str | None = None,
    ) -> UserRole:
        """Create a new 16-bit role or raise 409 on duplicate role_name."""
        if not 0 <= role_bitmask <= MAX_RBAC_BITMASK:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail={"code": "INVALID_BITMASK", "message": "Role bitmask must be 0..65535"},
            )
        if self.get_role(role_name) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "ROLE_EXISTS", "message": f"Role '{role_name}' already exists"},
            )
        role = UserRole(
            role_name=role_name,
            role_bitmask=role_bitmask,
            description=description,
        )
        self.db.add(role)
        self.db.commit()
        self.db.refresh(role)
        return role

    def update_role(
        self,
        *,
        role_name: str,
        role_bitmask: int,
        description: str | None = None,
    ) -> UserRole:
        """Update a role's 16-bit bitmask and optional description."""
        role = self.get_role(role_name)
        if role is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ROLE_NOT_FOUND", "message": f"Role '{role_name}' not found"},
            )
        if role_name == "IT_ADMIN":
            protected_bits = (
                USER_READ
                | USER_WRITE
                | MENU_MANAGE
                | INVENTORY_PRICE_WRITE
                | SHELF_LIFE_CONFIG
                | RECIPE_MANAGE
            )
            if (role_bitmask & protected_bits) != protected_bits:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "ADMIN_PERMISSION_PROTECTED",
                        "message": "Cannot revoke protected permissions from IT_ADMIN role",
                    },
                )
        role.role_bitmask = role_bitmask
        if description is not None:
            role.description = description
        self.db.commit()
        self.db.refresh(role)
        return role

    def delete_role(self, role_name: str) -> None:
        """Delete an unused role; reject with 409 when non-deleted users still hold it."""
        role = self.get_role(role_name)
        if role is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ROLE_NOT_FOUND", "message": f"Role '{role_name}' not found"},
            )
        assigned = (
            self.db.query(User)
            .filter(User.role_name == role_name, User.is_deleted.is_(False))
            .first()
        )
        if assigned is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "ROLE_IN_USE",
                    "message": f"Cannot delete role '{role_name}' while active users are assigned",
                },
            )
        self.db.delete(role)
        self.db.commit()
