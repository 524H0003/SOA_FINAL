"""Traceability response schemas for order-based traceability."""

from datetime import datetime

from pydantic import BaseModel, Field


class ReceiptChainItem(BaseModel):
    """Single receipt chain item in traceability."""

    receipt_id: str | None = None
    receipt_document_no: str | None = None
    receipt_received_at: datetime | None = None
    lot_no: str
    expiry_date: datetime | None = None
    received_qty: float
    unit: str
    supplier_code: str | None = None
    supplier_name: str | None = None


class TraceabilityOrderItem(BaseModel):
    """Single traceability item for an order."""

    order_id: str
    trace_type: str  # HOLD_CONSUME or STOCK_ISSUE
    ingredient_id: str
    ingredient_name: str | None = None
    warehouse_id: str
    warehouse_name: str | None = None
    quantity: float
    ledger_id: str
    ledger_created_at: datetime | None = None
    receipt_chain: list[ReceiptChainItem] = Field(default_factory=list)


class TraceabilityOrderResponse(BaseModel):
    """Response for order traceability endpoint."""

    order_id: str
    trace_chain: list[TraceabilityOrderItem] = Field(default_factory=list)
