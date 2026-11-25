"""StockReceiptCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class StockReceiptCreateRequest(BaseModel):
    """Request to create a new stock receipt."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    document_number: str = Field(..., examples=["GRN-2024-001"])
    supplier_name: str = Field(..., examples=["Fresh Produce Co."])
    lot_number: str = Field(..., examples=["LOT-2024-001"])
    quantity_received: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field(..., examples=["kg"])
    unit_cost: Decimal = Field(..., examples=[Decimal("25000")])
    notes: str | None = Field(None, examples=["Good quality"])
