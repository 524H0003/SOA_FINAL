"""Address definition."""

from pydantic import BaseModel, Field

from app.schemas.address.address_physical import AddressPhysical
from app.schemas.user.user_schemas import AddressCoordinate


class Address(BaseModel):
    """Địa chỉ đầy đủ bao gồm địa chỉ vật lý và tọa độ."""

    physical: AddressPhysical = Field(..., description="Địa chỉ vật lý hiển thị cho người dùng")
    coordinate: AddressCoordinate = Field(..., description="Tọa độ chính xác để định vị")
    label: str | None = Field(None, description="Nhãn địa chỉ (ví dụ: Nhà, Công ty, Mặc định)")
    is_default: bool = Field(default=False, description="Địa chỉ mặc định")
