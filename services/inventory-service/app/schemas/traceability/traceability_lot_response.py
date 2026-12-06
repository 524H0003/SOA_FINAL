"""Traceability response schemas for lot-based traceability."""

from datetime import datetime

from pydantic import BaseModel, Field


class TraceabilityLotItem(BaseModel):
    """Single traceability item for a lot."""

    lot_no: str
    trace_type: str  # INBOUND_RECEIPT or STOCK_TRANSFER
    ingredient_id: str
    ingredient_name: str | None = None
    # For INBOUND_RECEIPT
    received_qty: float | None = None
    unit: str | None = None
    expiry_date: datetime | None = None
    receipt_id: str | None = None
    receipt_document_no: str | None = None
    receipt_received_at: datetime | None = None
    supplier_code: str | None = None
    supplier_name: str | None = None
    # For STOCK_TRANSFER
    requested_qty: float | None = None
    shipped_qty: float | None = None
    transfer_id: str | None = None
    transfer_document_no: str | None = None
    transfer_status: str | None = None
    source_warehouse_id: str | None = None
    source_warehouse_name: str | None = None
    dest_warehouse_id: str | None = None
    dest_warehouse_name: str | None = None


class TraceabilityLotResponse(BaseModel):
    """Response for lot traceability endpoint."""

    lot_no: str
    trace_chain: list[TraceabilityLotItem] = Field(default_factory=list)
