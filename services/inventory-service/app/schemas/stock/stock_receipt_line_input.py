"""StockReceiptLineInput schema for UC-021 inbound receipt lines."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class StockReceiptLineInput(BaseModel):
    """Single ingredient lot received in a stock receipt."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    lot_no: str = Field(..., min_length=1, max_length=50)
    expiry_date: date
    received_qty: Decimal = Field(..., gt=Decimal("0"))
    unit: str = Field(..., min_length=1, max_length=20)
    supplier_sku: str | None = Field(default=None, max_length=100)
    supplier_item_name: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")
