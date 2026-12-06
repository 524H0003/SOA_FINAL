"""StockTransferCreateRequest schema for POST /api/v1/stock-transfers."""

from decimal import Decimal
from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class StockTransferLineCreateRequest(BaseModel):
    """Individual ingredient line for a stock transfer."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    lot_no: str = Field(..., min_length=1, max_length=50)
    expiry_date: date
    requested_qty: Decimal = Field(..., gt=0, max_digits=18, decimal_places=4)
    unit: str = Field(..., min_length=1, max_length=20)

    model_config = ConfigDict(extra="forbid")


class StockTransferCreateRequest(BaseModel):
    """Payload to create a stock transfer from MAIN to KITCHEN warehouse."""

    document_no: str = Field(..., min_length=1, max_length=50)
    source_warehouse_id: str = Field(..., min_length=1, max_length=36)
    dest_warehouse_id: str = Field(..., min_length=1, max_length=36)
    lines: list[StockTransferLineCreateRequest] = Field(..., min_length=1)
    notes: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(extra="forbid")