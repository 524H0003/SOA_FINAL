"""PermissionCatalogItem schema describing one RBAC bit flag."""

from pydantic import BaseModel


class PermissionCatalogItem(BaseModel):
    """Metadata for a single permission bit in the 16-bit RBAC bitmask."""

    bit: int
    value: int
    code: str
    scope: str
