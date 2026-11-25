"""VoucherHoldCreateRequest definition."""

from datetime import datetime

from pydantic import BaseModel, Field


class VoucherHoldCreateRequest(BaseModel):
    """Request to create a voucher hold."""

    voucher_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    quote_version: int = Field(..., examples=[1])
    expires_at: datetime = Field(..., examples=["2024-06-15T23:59:59Z"])
