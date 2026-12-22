"""RoleResponse schema."""

from pydantic import BaseModel, ConfigDict


class RoleResponse(BaseModel):
    """Serialized role lookup record."""

    role_name: str
    role_bitmask: int
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)
