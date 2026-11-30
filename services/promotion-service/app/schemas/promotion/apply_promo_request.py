"""ApplyPromoRequest schema for UC-034 promo validation and optional hold."""

from decimal import Decimal

from pydantic import BaseModel, Field


class ApplyPromoRequest(BaseModel):
    """Request to evaluate or reserve a promo code against a checkout subtotal."""

    voucher_code: str = Field(..., min_length=2, max_length=50)
    order_subtotal: Decimal = Field(..., ge=Decimal("0"))
    branch_id: str | None = None
    order_id: str | None = None
    quote_version: int = Field(default=1, ge=1)
    user_id: str | None = None
    reserve: bool = False
