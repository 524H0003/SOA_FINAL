"""IngredientPriceUpdateRequest schema for PATCH /api/v1/ingredients/{id}/price (UC-037)."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class IngredientPriceUpdateRequest(BaseModel):
    """Payload to update ingredient unit_cost with audit history (IT_ADMIN only)."""

    unit_cost: Decimal = Field(..., ge=Decimal("0"))

    model_config = ConfigDict(extra="forbid")
