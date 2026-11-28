"""RecipeBomItemSummary DTO returned by InventoryClient for UC-041."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class RecipeBomItemSummary(BaseModel):
    """Single BOM ingredient requirement per menu dish unit."""

    ingredient_id: str
    quantity_per_unit: Decimal = Decimal("0.00")

    model_config = ConfigDict(extra="ignore")
