"""PromotionUpdateRequest definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class PromotionUpdateRequest(BaseModel):
    """Request to update a promotion."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    value: Decimal | None = None
    min_order_amount: Decimal | None = None
    max_discount_amount: Decimal | None = None
    usage_limit: int | None = None
    is_active: bool | None = None
    valid_from: datetime | None = None
    valid_until: datetime | None = None
