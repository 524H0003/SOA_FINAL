"""Campaign Schemas module."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.discount_type import DiscountType


class CampaignCreateRequest(BaseModel):
    """Request to create a new campaign."""

    code: str = Field(..., min_length=1, max_length=50, examples=["SUMMER2024"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Summer Campaign 2024"])
    description: str | None = Field(None, examples=["20% off all summer items"])
    discount_type: DiscountType = Field(..., examples=[DiscountType.PERCENTAGE])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[1000])
    priority: int = Field(default=0, examples=[10])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])
