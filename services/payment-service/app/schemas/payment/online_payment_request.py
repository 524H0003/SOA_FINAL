"""OnlinePaymentRequest schema for UC-029 SePay VietQR payment initiation."""

from decimal import Decimal

from pydantic import BaseModel, Field


class OnlinePaymentRequest(BaseModel):
    """Initiate SePay VietQR for an existing attempt_id or a quoted order_id."""

    attempt_id: str | None = None
    order_id: str | None = None
    tip_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    provider: str = Field(default="sepay", max_length=50)
