"""OrderItemResponse definition."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class OrderItemResponse(BaseModel):
    """Order item response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["order-123"])
    menu_item_id: str = Field(..., examples=["item-789"])
    quantity: int = Field(..., examples=[2])
    unit_price: Decimal = Field(..., examples=[75000])
    total_price: Decimal = Field(..., examples=[150000])

    model_config = ConfigDict(from_attributes=True)
