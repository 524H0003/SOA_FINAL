"""UpdateUserStatusRequest definition."""

from pydantic import BaseModel, Field

from app.models.user_status import UserStatus


class UpdateUserStatusRequest(BaseModel):
    """Request to update user status."""

    user_status: UserStatus = Field(..., examples=["suspended"])
