"""DeleteAddressRequest definition."""

from pydantic import BaseModel, Field


class DeleteAddressRequest(BaseModel):
    """Schema yêu cầu xóa địa chỉ."""

    address_id: str = Field(..., description="ID của địa chỉ cần xóa")
