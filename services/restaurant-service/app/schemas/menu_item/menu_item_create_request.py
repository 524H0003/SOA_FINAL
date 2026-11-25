"""MenuItemCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class MenuItemCreateRequest(BaseModel):
    """Request to create a new menu item."""

    name: str = Field(..., min_length=1, max_length=100, json_schema_extra={"example": "Pho Bo"})
    description: str | None = Field(
        None, json_schema_extra={"example": "Vietnamese beef noodle soup"}
    )
    sell_price: Decimal = Field(..., json_schema_extra={"example": 85000})
    cost_price: Decimal = Field(..., json_schema_extra={"example": 45000})
    category_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    preparation_time: int = Field(15, json_schema_extra={"example": 20})
