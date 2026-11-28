"""RecipeItemInput schema for UC-021 dish BOM lines."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class RecipeItemInput(BaseModel):
    """Single ingredient consumption quantity per menu dish serving."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    quantity_per_unit: Decimal = Field(..., gt=Decimal("0"))
    unit: str = Field(..., min_length=1, max_length=20)

    model_config = ConfigDict(extra="forbid")
