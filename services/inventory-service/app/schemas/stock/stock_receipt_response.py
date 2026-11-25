"""StockReceiptResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StockReceiptResponse(BaseModel):
    """Stock receipt response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    document_number: str = Field(..., examples=["GRN-2024-001"])
    supplier_name: str = Field(..., examples=["Fresh Produce Co."])
    lot_number: str = Field(..., examples=["LOT-2024-001"])
    quantity_received: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    unit_cost: Decimal = Field(..., examples=[Decimal("25000")])
    notes: str | None = Field(None, examples=["Good quality"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
