"""StockReceiptResponse schema for UC-022 and UC-043."""

from datetime import datetime

from pydantic import BaseModel

from app.schemas.stock.stock_receipt_line_response import StockReceiptLineResponse


class StockReceiptResponse(BaseModel):
    """Serialized inbound stock receipt header with lot lines."""

    id: str
    document_no: str
    purchase_order_id: str | None = None
    supplier_ref: str
    warehouse_id: str
    received_by: str
    received_at: datetime
    lines: list[StockReceiptLineResponse]
