"""IngredientPriceSummary DTO returned by InventoryClient for UC-041."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class IngredientPriceSummary(BaseModel):
    """Current unit_cost for an ingredient."""

    ingredient_id: str
    unit_cost: Decimal = Decimal("0.00")

    model_config = ConfigDict(extra="ignore")
