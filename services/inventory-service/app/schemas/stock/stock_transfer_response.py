"""StockTransferResponse schema for GET /api/v1/stock-transfers."""

from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict


class StockTransferLineResponse(BaseModel):
    """Individual ingredient line in a stock transfer response."""

    id: str
    transfer_id: str
    ingredient_id: str
    lot_no: str
    expiry_date: datetime
    requested_qty: Decimal
    shipped_qty: Decimal
    received_qty: Decimal
    unit: str
    status: str
    is_deleted: bool

    model_config = ConfigDict(from_attributes=True, extra="forbid")


class StockTransferResponse(BaseModel):
    """Stock transfer document with lines."""

    id: str
    document_no: str
    source_warehouse_id: str
    dest_warehouse_id: str
    status: str
    requested_by: str
    requested_at: datetime
    shipped_by: Optional[str] = None
    shipped_at: Optional[datetime] = None
    received_by: Optional[str] = None
    received_at: Optional[datetime] = None
    notes: Optional[str] = None
    is_deleted: bool
    lines: list[StockTransferLineResponse] = []

    model_config = ConfigDict(from_attributes=True, extra="forbid")