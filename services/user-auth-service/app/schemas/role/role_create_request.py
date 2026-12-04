"""RoleCreateRequest schema bounded to 16-bit RBAC masks."""

from pydantic import BaseModel, ConfigDict, Field

from shared.security.bitmask import MAX_RBAC_BITMASK


class RoleCreateRequest(BaseModel):
    """Payload to define a new role in user_role."""

    role_name: str = Field(..., min_length=1, max_length=50, examples=["SHIFT_LEAD"])
    role_bitmask: int = Field(..., ge=0, le=MAX_RBAC_BITMASK, examples=[73])
    description: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")
