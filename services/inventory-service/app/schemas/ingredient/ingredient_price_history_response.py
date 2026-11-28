"""IngredientPriceHistoryResponse schema for UC-038 price audit entries."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class IngredientPriceHistoryResponse(BaseModel):
    """Serialized historical unit_cost change record."""

    id: str
    ingredient_id: str
    old_unit_cost: Decimal
    new_unit_cost: Decimal
    updated_by: str
    effective_at: datetime

    model_config = ConfigDict(from_attributes=True)
