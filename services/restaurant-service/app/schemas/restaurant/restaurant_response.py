"""RestaurantResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class RestaurantResponse(BaseModel):
    """Restaurant response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    name: str = Field(..., json_schema_extra={"example": "Gourmet Restaurant"})
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
