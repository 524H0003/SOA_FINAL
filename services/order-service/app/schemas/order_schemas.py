"""Pydantic schemas for Order service."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class OrderCreateRequest(BaseModel):
    """Request to create a new order."""

    user_id: str = Field(..., examples=["user-123"])
    restaurant_id: str = Field(..., examples=["restaurant-456"])
    total_amount: Decimal = Field(..., examples=[150000])
    delivery_address: str | None = Field(None, examples=["123 Main Street"])
    notes: str | None = Field(None, examples=["No onions please"])


class OrderItemCreateRequest(BaseModel):
    """Request to create a new order item."""

    menu_item_id: str = Field(..., examples=["item-789"])
    quantity: int = Field(..., ge=1, examples=[2])
    unit_price: Decimal = Field(..., examples=[75000])


class OrderItemUpdateRequest(BaseModel):
    """Request to update an order item."""

    menu_item_id: str | None = Field(None, examples=["item-789"])
    quantity: int | None = Field(None, ge=1, examples=[2])
    unit_price: Decimal | None = Field(None, examples=[75000])


class OrderStatusUpdateRequest(BaseModel):
    """Request to update order status."""

    status: str = Field(..., examples=["confirmed"])


class OrderResponse(BaseModel):
    """Order response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    user_id: str = Field(..., examples=["user-123"])
    restaurant_id: str = Field(..., examples=["restaurant-456"])
    status: str = Field(..., examples=["pending"])
    total_amount: Decimal = Field(..., examples=[150000])
    delivery_address: str | None = Field(None, examples=["123 Main Street"])
    notes: str | None = Field(None, examples=["No onions please"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderItemResponse(BaseModel):
    """Order item response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["order-123"])
    menu_item_id: str = Field(..., examples=["item-789"])
    quantity: int = Field(..., examples=[2])
    unit_price: Decimal = Field(..., examples=[75000])
    total_price: Decimal = Field(..., examples=[150000])

    model_config = ConfigDict(from_attributes=True)
