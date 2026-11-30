"""OrderItemUpdateRequest schema for PATCH /api/v1/orders/items/{itemId} (UC-012)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderItemUpdateRequest(BaseModel):
    """Partial update payload for a cart item (quantity=0 removes the item)."""

    quantity: int | None = Field(default=None, ge=0, le=99)
    modifier_name: str | None = Field(default=None, max_length=100)
    item_note: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(extra="forbid")
