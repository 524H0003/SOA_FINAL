"""StockReceiptCreateRequest schema for POST /api/v1/receipts (UC-021)."""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.stock.stock_receipt_line_input import StockReceiptLineInput


class StockReceiptCreateRequest(BaseModel):
    """Direct stock receipt payload with supplier source, lot numbers, and expiry dates."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    document_no: str = Field(..., min_length=1, max_length=50)
    supplier_ref: str = Field(..., min_length=1, max_length=255)
    purchase_order_id: str | None = Field(default=None, min_length=1, max_length=36)
    lines: list[StockReceiptLineInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
