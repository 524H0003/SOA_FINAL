"""CategoryResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CategoryResponse(BaseModel):
    """Category response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    name: str = Field(..., json_schema_extra={"example": "Appetizers"})
    description: str | None = Field(
        None, json_schema_extra={"example": "Starters and small plates"}
    )
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
