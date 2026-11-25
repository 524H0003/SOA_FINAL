"""VoucherHoldResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.voucher_hold_status import VoucherHoldStatus


class VoucherHoldResponse(BaseModel):
    """Voucher hold response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    voucher_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    quote_version: int = Field(..., examples=[1])
    status: VoucherHoldStatus = Field(..., examples=[VoucherHoldStatus.ACTIVE])
    expires_at: datetime = Field(..., examples=["2024-06-15T23:59:59Z"])
    confirmed_at: datetime | None = Field(None, examples=["2024-06-15T10:00:00Z"])
    consumed_at: datetime | None = Field(None, examples=["2024-06-15T10:30:00Z"])
    released_at: datetime | None = Field(None, examples=["2024-06-15T11:00:00Z"])
    notes: str | None = Field(None, examples=["Hold for order #123"])
    created_at: datetime = Field(..., examples=["2024-06-15T09:00:00Z"])
    updated_at: datetime = Field(..., examples=["2024-06-15T09:00:00Z"])

    model_config = ConfigDict(from_attributes=True)
