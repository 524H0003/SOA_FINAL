"""UpdateAddressRequest definition."""

from pydantic import BaseModel, Field

from app.schemas.address.address import Address


class UpdateAddressRequest(BaseModel):
    """Schema yêu cầu cập nhật địa chỉ hiện có."""

    address_id: str = Field(..., description="ID của địa chỉ cần cập nhật")
    address: Address = Field(..., description="Thông tin địa chỉ mới")
