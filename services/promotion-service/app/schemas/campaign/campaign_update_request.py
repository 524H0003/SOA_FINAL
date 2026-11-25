"""CampaignUpdateRequest definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.campaign_status import CampaignStatus


class CampaignUpdateRequest(BaseModel):
    """Request to update a campaign."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    discount_value: Decimal | None = None
    min_order_amount: Decimal | None = None
    max_discount_amount: Decimal | None = None
    usage_limit: int | None = None
    priority: int | None = None
    status: CampaignStatus | None = None
    valid_from: datetime | None = None
    valid_until: datetime | None = None
