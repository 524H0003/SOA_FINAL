"""StocktakeCountLineInput schema for UC-023 physical counting."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StocktakeCountLineInput(BaseModel):
    """Single ingredient physical count and optional indirect manual loss entry."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    counted_quantity: Decimal = Field(..., ge=Decimal("0"))
    manual_loss_quantity: Decimal = Field(default=Decimal("0.0000"), ge=Decimal("0"))

    model_config = ConfigDict(extra="forbid")
