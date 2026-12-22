"""CampaignCreateRequest schema for UC-033 campaign and voucher creation."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.discount_type import DiscountType


class CampaignCreateRequest(BaseModel):
    """Payload to create a new promotion campaign or voucher rule."""

    code: str = Field(..., min_length=2, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    branch_id: str | None = None
    discount_type: DiscountType
    discount_value: Decimal = Field(..., gt=Decimal("0"))
    max_discount: Decimal | None = Field(default=None, ge=Decimal("0"))
    min_order_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    starts_at: datetime
    ends_at: datetime
    usage_limit: int | None = Field(default=None, ge=1)
    priority: int = Field(default=100, ge=1)
    is_public: bool = True
    is_active: bool = True
