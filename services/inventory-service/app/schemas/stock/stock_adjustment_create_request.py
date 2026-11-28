"""StockAdjustmentCreateRequest schema for POST /api/v1/stock-adjustments (UC-025)."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StockAdjustmentCreateRequest(BaseModel):
    """Approved variance adjustment request with optimistic version and hold check."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    stocktake_id: str | None = Field(default=None, min_length=1, max_length=36)
    ingredient_id: str = Field(..., min_length=1, max_length=36)
    counted_quantity: Decimal = Field(..., ge=Decimal("0"))
    expected_version: int = Field(..., ge=1)
    approval_ref: str = Field(..., min_length=1, max_length=100)
    reason: str = Field(..., min_length=1, max_length=1000)

    model_config = ConfigDict(extra="forbid")
