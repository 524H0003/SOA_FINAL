"""PaymentAttemptCreateRequest schema for UC-029 payment attempt creation."""

from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.payment_method import PaymentMethod


class PaymentAttemptCreateRequest(BaseModel):
    """Payload to initiate an idempotent payment attempt against a quoted order."""

    order_id: str = Field(..., min_length=1, max_length=36)
    method: PaymentMethod = PaymentMethod.ONLINE_SEPAY
    tip_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    provider: str | None = Field(default=None, max_length=50)
