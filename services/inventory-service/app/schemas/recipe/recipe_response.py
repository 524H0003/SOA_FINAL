"""RecipeResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class RecipeResponse(BaseModel):
    """Recipe response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    menu_item_id: str = Field(..., examples=["menu-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity_per_portion: Decimal = Field(..., examples=[Decimal("0.2")])
    unit: str = Field(..., examples=["kg"])
    version: int = Field(..., examples=[1])
    is_active: bool = Field(..., examples=[True])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
