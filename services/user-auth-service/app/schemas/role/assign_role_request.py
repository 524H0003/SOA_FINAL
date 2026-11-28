"""AssignRoleRequest schema for UC-005 role assignment."""

from pydantic import BaseModel, ConfigDict, Field


class AssignRoleRequest(BaseModel):
    """Payload to assign a role from user_role to a target user."""

    role_name: str = Field(..., min_length=1, max_length=50, examples=["WAITER_CASHIER"])
    reason: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")
