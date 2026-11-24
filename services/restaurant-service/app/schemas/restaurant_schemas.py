"""Pydantic schemas for Restaurant & Menu service."""

from typing import Optional
from decimal import Decimal
from pydantic import BaseModel, Field

class RestaurantCreateRequest(BaseModel):
    """Request to create a new restaurant."""

    name: str = Field(..., min_length=1, max_length=100, example="Gourmet Restaurant")
    address: str = Field(None, example="123 Main Street")
    phone: str = Field(None, example="0901234567")

class RestaurantResponse(BaseModel):
    """Restaurant response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    name: str = Field(..., example="Gourmet Restaurant")
    address: Optional[str] = Field(None, example="123 Main Street")
    phone: Optional[str] = Field(None, example="0901234567")

    class Config:
        from_attributes = True

class MenuItemCreateRequest(BaseModel):
    """Request to create a new menu item."""

    name: str = Field(..., min_length=1, max_length=100, example="Pho Bo")
    description: Optional[str] = Field(None, example="Vietnamese beef noodle soup")
    sell_price: Decimal = Field(..., example=85000)
    cost_price: Decimal = Field(..., example=45000)
    category_id: str = Field(..., example="cat-1")
    preparation_time: int = Field(15, example=20)

class MenuItemResponse(BaseModel):
    """Menu item response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    name: str = Field(..., example="Pho Bo")
    sell_price: Decimal = Field(..., example=85000)
    is_available: bool = Field(True, example=True)

    class Config:
        from_attributes = True
