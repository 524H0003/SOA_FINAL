"""AssignRoleRequest definition."""

from pydantic import BaseModel, Field


class AssignRoleRequest(BaseModel):
    """Request to assign role to user."""

    role_name: str = Field(..., min_length=1, max_length=50, examples=["CASHIER"])
