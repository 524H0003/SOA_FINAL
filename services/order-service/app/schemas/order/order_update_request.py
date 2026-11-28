"""OrderUpdateRequest schema for PATCH /api/v1/orders/{orderId} (UC-015)."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.order_priority import OrderPriority
from app.schemas.order.requote_item_input import RequoteItemInput


class OrderUpdateRequest(BaseModel):
    """Partial update payload for an unlocked order's priority or items."""

    priority: OrderPriority | None = Field(default=None)
    items: list[RequoteItemInput] | None = Field(default=None, min_length=1)
    voucher_code: str | None = Field(default=None, min_length=1, max_length=64)
    expected_quote_version: int | None = Field(default=None, ge=0)

    model_config = ConfigDict(extra="forbid")
