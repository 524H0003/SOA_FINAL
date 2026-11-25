"""VoucherHoldReleaseRequest definition."""

from pydantic import BaseModel, Field


class VoucherHoldReleaseRequest(BaseModel):
    """Request to release a voucher hold."""

    hold_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    reason: str | None = Field(None, examples=["Payment failed"])
