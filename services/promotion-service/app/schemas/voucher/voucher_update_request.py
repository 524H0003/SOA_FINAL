"""VoucherUpdateRequest definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.voucher_status import VoucherStatus


class VoucherUpdateRequest(BaseModel):
    """Request to update a voucher."""

    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    discount_value: Decimal | None = None
    min_order_amount: Decimal | None = None
    max_discount_amount: Decimal | None = None
    usage_limit: int | None = None
    status: VoucherStatus | None = None
    valid_from: datetime | None = None
    valid_until: datetime | None = None
