"""ApplyPromoResponse definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class ApplyPromoResponse(BaseModel):
    """Response for applying a promotion code."""

    success: bool = Field(..., examples=[True])
    discount_amount: Decimal = Field(..., examples=[40000])
    voucher_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    hold_id: str | None = Field(None, examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    message: str | None = Field(None, examples=["Promotion applied successfully"])
