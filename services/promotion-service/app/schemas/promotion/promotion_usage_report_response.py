"""PromotionUsageReportResponse schema for UC-037 usage summary."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field

from app.schemas.promotion.campaign_usage_row import CampaignUsageRow


class PromotionUsageReportResponse(BaseModel):
    """Period promotion effectiveness summary distinguishing HELD, CONSUMED, and RELEASED."""

    from_date: date
    to_date: date
    total_held: int
    total_consumed: int
    total_released: int
    total_discount_applied: Decimal
    campaigns: list[CampaignUsageRow] = Field(default_factory=list)
