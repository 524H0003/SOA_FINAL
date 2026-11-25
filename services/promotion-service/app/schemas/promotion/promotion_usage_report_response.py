"""PromotionUsageReportResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class PromotionUsageReportResponse(BaseModel):
    """Response for promotion usage report."""

    campaign_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    campaign_name: str | None = Field(None, examples=["Summer Campaign 2024"])
    voucher_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    voucher_code: str | None = Field(None, examples=["VOUCHER001"])
    total_reserved: int = Field(..., examples=[100])
    total_consumed: int = Field(..., examples=[80])
    total_released: int = Field(..., examples=[20])
    total_discount_amount: Decimal = Field(..., examples=[1600000])
    data_as_of: datetime = Field(..., examples=["2024-06-30T23:59:59Z"])
    notes: str | None = Field(None, examples=["Data may have slight delay due to async processing"])
