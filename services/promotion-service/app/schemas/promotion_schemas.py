"""Pydantic schemas for Promotion service."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.promotion import PromotionType


class PromotionCreateRequest(BaseModel):
    """Request to create a new promotion."""

    code: str = Field(..., min_length=1, max_length=50, examples=["SUMMER20"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Summer Sale 20%"])
    description: str | None = Field(None, examples=["20% off all summer items"])
    type: PromotionType = Field(..., examples=[PromotionType.PERCENTAGE])
    value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[100])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])


class PromotionResponse(BaseModel):
    """Promotion response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["SUMMER20"])
    name: str = Field(..., examples=["Summer Sale 20%"])
    description: str | None = Field(None, examples=["20% off all summer items"])
    type: PromotionType = Field(..., examples=[PromotionType.PERCENTAGE])
    value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[100])
    used_count: int = Field(..., examples=[0])
    is_active: bool = Field(..., examples=[True])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])

    model_config = ConfigDict(from_attributes=True)


class PromotionUpdateRequest(BaseModel):
    """Request to update a promotion."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    value: Decimal | None = None
    min_order_amount: Decimal | None = None
    max_discount_amount: Decimal | None = None
    usage_limit: int | None = None
    is_active: bool | None = None
    valid_from: datetime | None = None
    valid_until: datetime | None = None
