"""UserListResponse definition."""

from pydantic import BaseModel, ConfigDict


class UserListResponse(BaseModel):
    """User list item for admin."""

    user_id: str
    email: str
    name: str | None = None
    role_name: str
    status: str
    created_at: str

    model_config = ConfigDict(from_attributes=True)
