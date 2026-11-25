"""AddressPhysical definition."""

from pydantic import BaseModel, Field


class AddressPhysical(BaseModel):
    """Địa chỉ vật lý dễ đọc cho người dùng."""

    street: str = Field(..., description="Số nhà, tên đường")
    ward: str | None = Field(None, description="Phường/Xã")
    district: str | None = Field(None, description="Quận/Huyện")
    city: str = Field(..., description="Thành phố/Tỉnh")
    country: str = Field(default="Vietnam", description="Quốc gia")
