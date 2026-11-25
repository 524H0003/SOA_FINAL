"""StocktakeResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StocktakeResponse(BaseModel):
    """Stocktake response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    counted_quantity: Decimal = Field(..., examples=[Decimal("95")])
    book_quantity: Decimal = Field(..., examples=[Decimal("100")])
    variance: Decimal = Field(..., examples=[Decimal("-5")])
    unit: str = Field(..., examples=["kg"])
    status: str = Field(..., examples=["pending"])
    notes: str | None = Field(None, examples=["Minor variance"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
