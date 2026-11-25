"""PromotionUsageReportRequest definition."""

from datetime import datetime

from pydantic import BaseModel, Field


class PromotionUsageReportRequest(BaseModel):
    """Request for promotion usage report."""

    campaign_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    voucher_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    date_from: datetime | None = Field(None, examples=["2024-06-01T00:00:00Z"])
    date_to: datetime | None = Field(None, examples=["2024-06-30T23:59:59Z"])
