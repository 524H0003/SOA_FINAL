"""CampaignUpdateRequest schema for UC-033 campaign and voucher updates."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.discount_type import DiscountType


class CampaignUpdateRequest(BaseModel):
    """Partial update payload for an existing promotion campaign/voucher."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    branch_id: str | None = None
    discount_type: DiscountType | None = None
    discount_value: Decimal | None = Field(default=None, gt=Decimal("0"))
    max_discount: Decimal | None = Field(default=None, ge=Decimal("0"))
    min_order_amount: Decimal | None = Field(default=None, ge=Decimal("0"))
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    usage_limit: int | None = Field(default=None, ge=1)
    priority: int | None = Field(default=None, ge=1)
    is_public: bool | None = None
    is_active: bool | None = None
