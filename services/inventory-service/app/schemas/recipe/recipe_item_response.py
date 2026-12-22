"""RecipeItemResponse schema for UC-020."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class RecipeItemResponse(BaseModel):
    """Serialized BOM ingredient line."""

    id: str
    ingredient_id: str
    quantity_per_unit: Decimal
    unit: str

    model_config = ConfigDict(from_attributes=True)
