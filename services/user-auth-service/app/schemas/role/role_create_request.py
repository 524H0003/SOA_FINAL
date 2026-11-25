"""RoleCreateRequest definition."""

from pydantic import BaseModel, Field


class RoleCreateRequest(BaseModel):
    """Request to create a new role."""

    role_name: str = Field(..., min_length=1, max_length=50, examples=["CASHIER"])
    role_bitmask: int = Field(..., ge=0, examples=[2])
    description: str | None = Field(None, examples=["Cashier role"])
