"""Payment creation request schema."""

from decimal import Decimal

from app.models.payment_method import PaymentMethod
from pydantic import BaseModel, Field


class PaymentCreateRequest(BaseModel):
    """Request to create a new payment."""

    order_id: str = Field(..., examples=["order-123"])
    amount: Decimal = Field(..., examples=[Decimal("150000")])
    method: PaymentMethod = Field(..., examples=[PaymentMethod.CARD])
    transaction_id: str | None = Field(None, examples=["txn_abc123"])
