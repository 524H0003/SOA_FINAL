"""PurchaseOrderCreateRequest schema for POST /api/v1/purchase-orders (UC-042)."""

from datetime import date

from app.schemas.procurement.purchase_order_line_input import PurchaseOrderLineInput
from pydantic import BaseModel, ConfigDict, Field


class PurchaseOrderCreateRequest(BaseModel):
    """Payload to create a PENDING purchase order for a branch default warehouse."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    supplier_id: str = Field(..., min_length=1, max_length=36)
    order_date: date | None = Field(default=None)
    expected_date: date | None = Field(default=None)
    order_note: str | None = Field(default=None, max_length=1000)
    lines: list[PurchaseOrderLineInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
