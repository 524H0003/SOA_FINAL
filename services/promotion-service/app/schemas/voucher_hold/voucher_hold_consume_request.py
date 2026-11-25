"""VoucherHoldConsumeRequest definition."""

from pydantic import BaseModel, Field


class VoucherHoldConsumeRequest(BaseModel):
    """Request to consume a voucher hold."""

    hold_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
