"""RecipeCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class RecipeCreateRequest(BaseModel):
    """Request to create a new recipe (BOM)."""

    menu_item_id: str = Field(..., examples=["menu-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity_per_portion: Decimal = Field(..., examples=[Decimal("0.2")])
    unit: str = Field(..., examples=["kg"])
    version: int = Field(1, examples=[1])
    is_active: bool = Field(True, examples=[True])
