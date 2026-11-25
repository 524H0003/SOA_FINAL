"""IngredientUpdateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class IngredientUpdateRequest(BaseModel):
    """Request to update an ingredient."""

    name: str | None = Field(None, min_length=1, max_length=100, examples=["Tomato"])
    description: str | None = Field(None, examples=["Fresh red tomatoes"])
    unit: str | None = Field(None, examples=["kg"])
    cost_per_unit: Decimal | None = Field(None, examples=[Decimal("25000")])
    supplier_id: str | None = Field(None, examples=["supplier-456"])
