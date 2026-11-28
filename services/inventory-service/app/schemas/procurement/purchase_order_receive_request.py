"""PurchaseOrderReceiveRequest schema for POST /api/v1/purchase-orders/{poId}/receive."""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.procurement.purchase_order_receive_line_input import (
    PurchaseOrderReceiveLineInput,
)


class PurchaseOrderReceiveRequest(BaseModel):
    """Manager delivery verification payload transitioning PO PENDING -> RECEIVED."""

    document_no: str = Field(..., min_length=1, max_length=50)
    lines: list[PurchaseOrderReceiveLineInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
