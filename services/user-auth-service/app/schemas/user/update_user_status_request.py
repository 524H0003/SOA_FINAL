"""UpdateUserStatusRequest definition."""

from app.models.user_status import UserStatus
from pydantic import BaseModel, Field


class UpdateUserStatusRequest(BaseModel):
    """Request to update user status."""

    user_status: UserStatus = Field(..., examples=["suspended"])
