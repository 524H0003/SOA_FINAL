"""OrderRequoteRequest schema for POST /api/v1/orders/{orderId}/requote (UC-014)."""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.order.requote_item_input import RequoteItemInput


class OrderRequoteRequest(BaseModel):
    """Payload to edit an unlocked order and safely replace stock/voucher holds."""

    items: list[RequoteItemInput] = Field(..., min_length=1)
    voucher_code: str | None = Field(default=None, min_length=1, max_length=64)
    expected_quote_version: int | None = Field(default=None, ge=0)

    model_config = ConfigDict(extra="forbid")
