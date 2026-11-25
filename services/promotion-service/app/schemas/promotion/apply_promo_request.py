"""ApplyPromoRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class ApplyPromoRequest(BaseModel):
    """Request to apply a promotion code."""

    code: str = Field(..., min_length=1, max_length=50, examples=["SUMMER20"])
    order_amount: Decimal = Field(..., examples=[200000])
    checkout_id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    quote_version: int = Field(..., examples=[1])
