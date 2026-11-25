"""VoucherResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.voucher_status import VoucherStatus


class VoucherResponse(BaseModel):
    """Voucher response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    campaign_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["VOUCHER001"])
    name: str = Field(..., examples=["Summer Voucher 1"])
    description: str | None = Field(None, examples=["20% off for VIP customers"])
    discount_type: str = Field(..., examples=["percentage"])
    discount_value: Decimal = Field(..., examples=[20])
    min_order_amount: Decimal | None = Field(None, examples=[100000])
    max_discount_amount: Decimal | None = Field(None, examples=[50000])
    usage_limit: int | None = Field(None, examples=[100])
    used_count: int = Field(..., examples=[0])
    status: VoucherStatus = Field(..., examples=[VoucherStatus.ACTIVE])
    valid_from: datetime = Field(..., examples=["2024-06-01T00:00:00Z"])
    valid_until: datetime = Field(..., examples=["2024-08-31T23:59:59Z"])
    created_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])
    updated_at: datetime = Field(..., examples=["2024-05-01T00:00:00Z"])

    model_config = ConfigDict(from_attributes=True)
