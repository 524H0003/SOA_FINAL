"""Payment creation request schema."""

from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.payment_method import PaymentMethod


class PaymentCreateRequest(BaseModel):
    """Request to create a new payment."""

    order_id: str = Field(..., examples=["order-123"])
    amount: Decimal = Field(..., examples=[Decimal("150000")])
    method: PaymentMethod = Field(..., examples=[PaymentMethod.CARD])
    transaction_id: str | None = Field(None, examples=["txn_abc123"])
