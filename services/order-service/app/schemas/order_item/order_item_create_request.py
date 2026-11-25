"""OrderItemCreateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class OrderItemCreateRequest(BaseModel):
    """Request to create a new order item."""

    menu_item_id: str = Field(..., examples=["item-789"])
    quantity: int = Field(..., ge=1, examples=[2])
    unit_price: Decimal = Field(..., examples=[75000])
