"""AddAddressRequest definition."""

from pydantic import BaseModel, Field

from app.schemas.address.address import Address


class AddAddressRequest(BaseModel):
    """Schema yêu cầu thêm địa chỉ mới cho người dùng."""

    address: Address = Field(..., description="Thông tin địa chỉ đầy đủ")
