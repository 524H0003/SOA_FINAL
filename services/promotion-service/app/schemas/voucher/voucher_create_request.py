"""VoucherCreateRequest definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class VoucherCreateRequest(BaseModel):
    """Request to create a new voucher."""

    campaign_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., min_length=1, max_length=50, examples=["VOUCHER001"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Summer Voucher 1"])
    description: str | None = Field(None, examples=["20% off for VIP customers"])
    discount_type: str = Field(..., examples=["percentage"])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[100])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])
