"""UserListResponse schema for admin user directory listing."""

from pydantic import BaseModel, ConfigDict


class UserListResponse(BaseModel):
    """Admin user list item including branch_id, phone, and 16-bit permissions."""

    user_id: str
    email: str
    phone: str | None = None
    full_name: str | None = None
    branch_id: str | None = None
    role_name: str
    status: str
    is_active: bool
    permissions_bitmask: int
    created_at: str

    model_config = ConfigDict(from_attributes=True)
