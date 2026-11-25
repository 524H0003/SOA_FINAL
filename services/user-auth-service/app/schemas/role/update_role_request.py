"""UpdateRoleRequest definition."""

from pydantic import BaseModel, Field


class UpdateRoleRequest(BaseModel):
    """Request to update role bitmask."""

    role_bitmask: int = Field(..., ge=0, examples=[4])
