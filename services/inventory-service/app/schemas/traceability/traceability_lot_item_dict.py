"""Typed dictionary for a lot traceability item."""

from typing import TypedDict


class TraceabilityLotItemDict(TypedDict, total=False):
    """Lot traceability item returned by traceability queries."""

    lot_no: str
    trace_type: str
    ingredient_id: str
    ingredient_name: str | None
    received_qty: float | None
    unit: str | None
    expiry_date: str | None
    receipt_id: str | None
    receipt_document_no: str | None
    receipt_received_at: str | None
    supplier_code: str | None
    supplier_name: str | None
    requested_qty: float | None
    shipped_qty: float | None
    transfer_id: str | None
    transfer_document_no: str | None
    transfer_status: str | None
    source_warehouse_id: str | None
    source_warehouse_name: str | None
    dest_warehouse_id: str | None
    dest_warehouse_name: str | None
