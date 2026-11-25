"""Payment response schema."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus


class PaymentResponse(BaseModel):
    """Payment response schema."""

    model_config = ConfigDict(from_attributes=True)

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    order_id: str = Field(..., examples=["order-123"])
    amount: Decimal = Field(..., examples=[Decimal("150000")])
    status: PaymentStatus = Field(..., examples=[PaymentStatus.PENDING])
    method: PaymentMethod = Field(..., examples=[PaymentMethod.CARD])
    transaction_id: str | None = Field(None, examples=["txn_abc123"])
    paid_at: datetime | None = Field(None, examples=["2024-01-15T10:30:00Z"])
