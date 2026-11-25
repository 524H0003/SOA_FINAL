"""Promotion Schemas module."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.promotion_type import PromotionType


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
