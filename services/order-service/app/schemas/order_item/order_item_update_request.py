"""OrderItemUpdateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class OrderItemUpdateRequest(BaseModel):
    """Request to update an order item."""

    menu_item_id: str | None = Field(None, examples=["item-789"])
    quantity: int | None = Field(None, ge=1, examples=[2])
    unit_price: Decimal | None = Field(None, examples=[75000])
