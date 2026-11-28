"""StockAdjustmentResponse schema for UC-025."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class StockAdjustmentResponse(BaseModel):
    """Serialized approved stock variance adjustment record."""

    id: str
    stocktake_id: str | None = None
    warehouse_id: str
    ingredient_id: str
    counted_quantity: Decimal
    difference: Decimal
    approval_ref: str
    approved_by: str
    reason: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
