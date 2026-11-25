"""IngredientResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class IngredientResponse(BaseModel):
    """Ingredient response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    name: str = Field(..., examples=["Tomato"])
    description: str | None = Field(None, examples=["Fresh red tomatoes"])
    unit: str = Field(..., examples=["kg"])
    cost_per_unit: Decimal = Field(..., examples=[Decimal("25000")])
    supplier_id: str | None = Field(None, examples=["supplier-456"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
