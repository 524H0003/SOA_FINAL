"""Pydantic schemas for Order service."""

from typing import Optional, List
from decimal import Decimal
from pydantic import BaseModel, Field
from datetime import datetime

class OrderCreateRequest(BaseModel):
    """Request to create a new order."""

    user_id: str = Field(..., example="user-123")
    restaurant_id: str = Field(..., example="restaurant-456")
    total_amount: Decimal = Field(..., example=150000)
    delivery_address: Optional[str] = Field(None, example="123 Main Street")
    notes: Optional[str] = Field(None, example="No onions please")

class OrderItemCreateRequest(BaseModel):
    """Request to create a new order item."""

    menu_item_id: str = Field(..., example="item-789")
    quantity: int = Field(..., ge=1, example=2)
    unit_price: Decimal = Field(..., example=75000)

class OrderResponse(BaseModel):
    """Order response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    user_id: str = Field(..., example="user-123")
    restaurant_id: str = Field(..., example="restaurant-456")
    status: str = Field(..., example="pending")
    total_amount: Decimal = Field(..., example=150000)
    delivery_address: Optional[str] = Field(None, example="123 Main Street")
    notes: Optional[str] = Field(None, example="No onions please")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class OrderItemResponse(BaseModel):
    """Order item response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    order_id: str = Field(..., example="order-123")
    menu_item_id: str = Field(..., example="item-789")
    quantity: int = Field(..., example=2)
    unit_price: Decimal = Field(..., example=75000)
    total_price: Decimal = Field(..., example=150000)

    class Config:
        from_attributes = True
