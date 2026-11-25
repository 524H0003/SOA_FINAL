"""RoleResponse definition."""

from pydantic import BaseModel, ConfigDict


class RoleResponse(BaseModel):
    """Role response."""

    role_name: str
    role_bitmask: int
    description: str | None = None

    model_config = ConfigDict(from_attributes=True)
