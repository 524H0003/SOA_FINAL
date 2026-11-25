"""CampaignResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.campaign_status import CampaignStatus
from app.models.discount_type import DiscountType


class CampaignResponse(BaseModel):
    """Campaign response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["SUMMER2024"])
    name: str = Field(..., examples=["Summer Campaign 2024"])
    description: str | None = Field(None, examples=["20% off all summer items"])
    discount_type: DiscountType = Field(..., examples=[DiscountType.PERCENTAGE])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[1000])
    used_count: int = Field(..., examples=[0])
    priority: int = Field(..., examples=[10])
    status: CampaignStatus = Field(..., examples=[CampaignStatus.ACTIVE])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])
    created_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])
    updated_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])

    model_config = ConfigDict(from_attributes=True)
