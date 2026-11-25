"""RecipeUpdateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class RecipeUpdateRequest(BaseModel):
    """Request to update a recipe."""

    menu_item_id: str | None = Field(None, examples=["menu-123"])
    ingredient_id: str | None = Field(None, examples=["ingredient-123"])
    quantity_per_portion: Decimal | None = Field(None, examples=[Decimal("0.2")])
    unit: str | None = Field(None, examples=["kg"])
    version: int | None = Field(None, examples=[1])
    is_active: bool | None = Field(None, examples=[True])
