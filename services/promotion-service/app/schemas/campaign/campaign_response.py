"""CampaignResponse schema for UC-033 campaign and voucher endpoints."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.discount_type import DiscountType


class CampaignResponse(BaseModel):
    """Serialized promotion campaign / voucher configuration."""

    id: str
    code: str
    name: str
    branch_id: str | None = None
    discount_type: DiscountType
    discount_value: Decimal
    max_discount: Decimal | None = None
    min_order_amount: Decimal
    starts_at: datetime
    ends_at: datetime
    usage_limit: int | None = None
    held_count: int = 0
    consumed_count: int = 0
    released_count: int = 0
    total_discount_applied: Decimal = Decimal("0.00")
    priority: int
    is_public: bool
    is_active: bool
    version: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
