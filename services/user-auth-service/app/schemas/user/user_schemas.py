"""User Schemas module."""

from pydantic import BaseModel, Field


class AddressCoordinate(BaseModel):
    """Tọa độ địa lý chính xác (latitude, longitude)."""

    latitude: float = Field(..., ge=-90, le=90, description="Vĩ độ (-90 đến 90)")
    longitude: float = Field(..., ge=-180, le=180, description="Kinh độ (-180 đến 180)")
