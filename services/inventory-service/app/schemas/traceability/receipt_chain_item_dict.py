"""Typed dictionary for a receipt chain item in traceability results."""

from typing import TypedDict


class ReceiptChainItemDict(TypedDict):
    """Receipt chain item returned by traceability queries."""

    receipt_id: str | None
    receipt_document_no: str | None
    receipt_received_at: str | None
    lot_no: str
    expiry_date: str | None
    received_qty: float
    unit: str
    supplier_code: str | None
    supplier_name: str | None
    supplier_sku: str | None
    supplier_item_name: str | None
