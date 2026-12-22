"""Receipt chain item schema for order traceability."""

from datetime import datetime

from pydantic import BaseModel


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
