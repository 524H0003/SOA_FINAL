"""Order Schemas module."""

from decimal import Decimal

from pydantic import BaseModel, Field


class OrderCreateRequest(BaseModel):
    """Request to create a new order."""

    user_id: str = Field(..., examples=["user-123"])
    restaurant_id: str = Field(..., examples=["restaurant-456"])
    total_amount: Decimal = Field(..., examples=[150000])
    delivery_address: str | None = Field(None, examples=["123 Main Street"])
    notes: str | None = Field(None, examples=["No onions please"])
