"""UpdateRoleRequest schema bounded to 16-bit RBAC masks."""

from pydantic import BaseModel, ConfigDict, Field

from shared.security.bitmask import MAX_RBAC_BITMASK


class UpdateRoleRequest(BaseModel):
    """Payload to update a role's 16-bit bitmask or description."""

    role_bitmask: int = Field(..., ge=0, le=MAX_RBAC_BITMASK, examples=[3305])
    description: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")
