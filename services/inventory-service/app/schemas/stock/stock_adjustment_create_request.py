"""StockAdjustmentCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class StockAdjustmentCreateRequest(BaseModel):
    """Request to create a new stock adjustment."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    stocktake_id: str | None = Field(None, examples=["stocktake-123"])
    quantity_before: Decimal = Field(..., examples=[Decimal("100")])
    quantity_after: Decimal = Field(..., examples=[Decimal("95")])
    adjustment_quantity: Decimal = Field(..., examples=[Decimal("-5")])
    unit: str = Field(..., examples=["kg"])
    reason: str = Field(..., examples=["stocktake_variance"])
    notes: str | None = Field(None, examples=["Approved by manager"])
