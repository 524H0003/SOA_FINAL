"""PurchaseOrderResponse schema for UC-042."""

from datetime import date, datetime

from pydantic import BaseModel

from app.models.purchase_order_status import PurchaseOrderStatus
from app.schemas.procurement.purchase_order_line_response import (
    PurchaseOrderLineResponse,
)


class PurchaseOrderResponse(BaseModel):
    """Serialized purchase order header including line items and optional linked receipt ID."""

    id: str
    branch_id: str
    warehouse_id: str
    supplier_id: str
    order_date: date
    expected_date: date | None = None
    received_at: datetime | None = None
    status: PurchaseOrderStatus
    order_note: str | None = None
    receipt_id: str | None = None
    lines: list[PurchaseOrderLineResponse]
    created_at: datetime
    updated_at: datetime
