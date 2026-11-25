"""MenuItemResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.menu_item_state import MenuItemState


class MenuItemResponse(BaseModel):
    """Menu item response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    name: str = Field(..., json_schema_extra={"example": "Pho Bo"})
    description: str | None = Field(
        None, json_schema_extra={"example": "Vietnamese beef noodle soup"}
    )
    sell_price: Decimal = Field(..., json_schema_extra={"example": 85000})
    cost_price: Decimal = Field(..., json_schema_extra={"example": 45000})
    category_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    preparation_time: int = Field(..., json_schema_extra={"example": 20})
    state: MenuItemState = Field(..., json_schema_extra={"example": MenuItemState.PUBLISHED})
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
