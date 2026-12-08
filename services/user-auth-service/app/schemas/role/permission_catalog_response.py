"""PermissionCatalogResponse schema for GET /api/v1/admin/permissions/catalog."""

from pydantic import BaseModel

from app.schemas.role.permission_catalog_item import PermissionCatalogItem
from app.schemas.role.role_response import RoleResponse


class PermissionCatalogResponse(BaseModel):
    """Full 16-bit RBAC catalog and active roles stored in user_role."""

    bit_width: int = 16
    permissions: list[PermissionCatalogItem]
    roles: list[RoleResponse]
