"""MenuItemUpdateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.menu_item_state import MenuItemState


class MenuItemUpdateRequest(BaseModel):
    """Request to update a menu item."""

    name: str | None = Field(
        None, min_length=1, max_length=100, json_schema_extra={"example": "Pho Bo"}
    )
    description: str | None = Field(
        None, json_schema_extra={"example": "Vietnamese beef noodle soup"}
    )
    sell_price: Decimal | None = Field(None, json_schema_extra={"example": 85000})
    cost_price: Decimal | None = Field(None, json_schema_extra={"example": 45000})
    category_id: str | None = Field(
        None, json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    preparation_time: int | None = Field(None, json_schema_extra={"example": 20})
    state: MenuItemState | None = Field(
        None, json_schema_extra={"example": MenuItemState.PUBLISHED}
    )
