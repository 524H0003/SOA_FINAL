"""StockAdjustmentResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StockAdjustmentResponse(BaseModel):
    """Stock adjustment response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    stocktake_id: str | None = Field(None, examples=["stocktake-123"])
    quantity_before: Decimal = Field(..., examples=[Decimal("100")])
    quantity_after: Decimal = Field(..., examples=[Decimal("95")])
    adjustment_quantity: Decimal = Field(..., examples=[Decimal("-5")])
    unit: str = Field(..., examples=["kg"])
    reason: str = Field(..., examples=["stocktake_variance"])
    notes: str | None = Field(None, examples=["Approved by manager"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
