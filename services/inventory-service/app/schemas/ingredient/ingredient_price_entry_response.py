"""IngredientPriceEntryResponse schema for GET /api/v1/ingredients/prices (UC-037)."""

from decimal import Decimal

from app.schemas.ingredient.ingredient_price_history_response import (
    IngredientPriceHistoryResponse,
)
from pydantic import BaseModel


class IngredientPriceEntryResponse(BaseModel):
    """Current ingredient cost paired with its recent price change audit history."""

    ingredient_id: str
    name: str
    category: str
    unit: str
    unit_cost: Decimal
    history: list[IngredientPriceHistoryResponse]
