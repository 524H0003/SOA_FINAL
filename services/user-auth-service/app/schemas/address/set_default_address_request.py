"""SetDefaultAddressRequest definition."""

from pydantic import BaseModel, Field


class SetDefaultAddressRequest(BaseModel):
    """Schema yêu cầu đặt địa chỉ mặc định."""

    address_id: str = Field(..., description="ID của địa chỉ cần đặt làm mặc định")
