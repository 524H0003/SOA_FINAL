"""IngredientResponse schema for UC-018."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class IngredientResponse(BaseModel):
    """Serialized catalog ingredient record."""

    id: str
    sku: str | None = None
    name: str
    category: str
    unit: str
    unit_cost: Decimal
    min_threshold: Decimal
    opened_shelf_life_hours: int
    storage_condition: str = "0-5°C"
    supplier_ref: str | None = None
    specification: str | None = None
    usage_instructions: str | None = None
    image_url: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
