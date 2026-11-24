"""Pydantic schemas for Promotion service."""

from typing import Optional
from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel, Field
from app.models.promotion import PromotionType

class PromotionCreateRequest(BaseModel):
    """Request to create a new promotion."""

    code: str = Field(..., min_length=1, max_length=50, example="SUMMER20")
    name: str = Field(..., min_length=1, max_length=100, example="Summer Sale 20%")
    description: Optional[str] = Field(None, example="20% off all summer items")
    type: PromotionType = Field(..., example=PromotionType.PERCENTAGE)
    value: Decimal = Field(..., example=20)
    min_order_amount: Optional[Decimal] = Field(None, example=100000)
    max_discount_amount: Optional[Decimal] = Field(None, example=50000)
    usage_limit: Optional[int] = Field(None, example=100)
    valid_from: datetime = Field(..., example="2024-06-01T00:00:00Z")
    valid_until: datetime = Field(..., example="2024-08-31T23:59:59Z")

class PromotionResponse(BaseModel):
    """Promotion response schema."""

    id: str = Field(..., example="e5f6a7b8-c9d0-1234-efab-567890123456")
    code: str = Field(..., example="SUMMER20")
    name: str = Field(..., example="Summer Sale 20%")
    description: Optional[str] = Field(None, example="20% off all summer items")
    type: PromotionType = Field(..., example=PromotionType.PERCENTAGE)
    value: Decimal = Field(..., example=20)
    min_order_amount: Optional[Decimal] = Field(None, example=100000)
    max_discount_amount: Optional[Decimal] = Field(None, example=50000)
    usage_limit: Optional[int] = Field(None, example=100)
    used_count: int = Field(..., example=0)
    is_active: bool = Field(..., example=True)
    valid_from: datetime = Field(..., example="2024-06-01T00:00:00Z")
    valid_until: datetime = Field(..., example="2024-08-31T23:59:59Z")

    class Config:
        from_attributes = True

class PromotionUpdateRequest(BaseModel):
    """Request to update a promotion."""

    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    value: Optional[Decimal] = None
    min_order_amount: Optional[Decimal] = None
    max_discount_amount: Optional[Decimal] = None
    usage_limit: Optional[int] = None
    is_active: Optional[bool] = None
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
