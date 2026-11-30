"""IngredientResponse schema for UC-018."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class IngredientResponse(BaseModel):
    """Serialized catalog ingredient record."""

    id: str
    name: str
    category: str
    unit: str
    unit_cost: Decimal
    min_threshold: Decimal
    opened_shelf_life_hours: int
    supplier_ref: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
