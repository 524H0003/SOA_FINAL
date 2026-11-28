"""ApplyPromoResponse schema for UC-035 promo code evaluation."""

from decimal import Decimal

from pydantic import BaseModel


class ApplyPromoResponse(BaseModel):
    """Evaluation result showing eligibility, discount, final subtotal, and optional hold_id."""

    eligible: bool
    voucher_code: str
    campaign_id: str | None = None
    discount_amount: Decimal = Decimal("0.00")
    final_amount: Decimal
    hold_id: str | None = None
    reason: str | None = None
