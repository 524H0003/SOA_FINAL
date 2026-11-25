"""UserResponse definition."""

from pydantic import BaseModel, ConfigDict, EmailStr


class UserResponse(BaseModel):
    """Schema trả về thông tin chi tiết tài khoản người dùng."""

    id: str
    email: EmailStr
    full_name: str
    status: str
    permissions_bitmask: int

    model_config = ConfigDict(from_attributes=True)
