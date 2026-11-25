"""IngredientCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class IngredientCreateRequest(BaseModel):
    """Request to create a new ingredient."""

    name: str = Field(..., min_length=1, max_length=100, examples=["Tomato"])
    description: str | None = Field(None, examples=["Fresh red tomatoes"])
    unit: str = Field("kg", examples=["kg"])
    cost_per_unit: Decimal = Field(..., examples=[Decimal("25000")])
    supplier_id: str | None = Field(None, examples=["supplier-456"])
