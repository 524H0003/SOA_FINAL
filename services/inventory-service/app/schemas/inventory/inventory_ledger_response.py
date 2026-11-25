"""InventoryLedgerResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class InventoryLedgerResponse(BaseModel):
    """Inventory ledger response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    movement_type: str = Field(..., examples=["receipt"])
    reference_type: str = Field(..., examples=["stock_receipt"])
    reference_id: str = Field(..., examples=["receipt-123"])
    quantity_change: Decimal = Field(..., examples=[Decimal("100")])
    quantity_before: Decimal = Field(..., examples=[Decimal("0")])
    quantity_after: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    notes: str | None = Field(None, examples=["Initial stock"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
