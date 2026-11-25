"""StocktakeCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class StocktakeCreateRequest(BaseModel):
    """Request to create a new stocktake."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    counted_quantity: Decimal = Field(..., examples=[Decimal("95")])
    book_quantity: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["Minor variance"])
