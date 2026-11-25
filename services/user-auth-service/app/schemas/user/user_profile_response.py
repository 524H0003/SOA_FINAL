"""UserResponse definition."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.address.address import Address


class UserResponse(BaseModel):
    """Schema trả về thông tin chi tiết tài khoản người dùng."""

    id: str
    email: EmailStr
    full_name: str
    status: str
    permissions_bitmask: int
    addresses: list[Address] = Field(default_factory=list, description="Danh sách địa chỉ")

    model_config = ConfigDict(from_attributes=True)
