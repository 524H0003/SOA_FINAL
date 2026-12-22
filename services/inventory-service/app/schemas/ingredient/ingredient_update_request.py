"""IngredientUpdateRequest schema for PATCH /api/v1/ingredients/{id} (UC-018)."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class IngredientUpdateRequest(BaseModel):
    """Partial update payload for ingredient attributes (price uses UC-037 endpoint)."""

    sku: str | None = Field(default=None, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=255)
    category: str | None = Field(default=None, min_length=1, max_length=100)
    unit: str | None = Field(default=None, min_length=1, max_length=20)
    min_threshold: Decimal | None = Field(default=None, ge=Decimal("0"))
    opened_shelf_life_hours: int | None = Field(default=None, ge=1)
    supplier_ref: str | None = Field(default=None, max_length=255)
    is_active: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
