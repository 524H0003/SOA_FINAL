"""ReceiptResponse schema returned by UC-033 receipt lookup."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.payment_method import PaymentMethod


class ReceiptResponse(BaseModel):
    """Issued receipt details for a SUCCEEDED payment attempt."""

    id: str
    receipt_no: str
    result_id: str
    attempt_id: str
    order_id: str
    settlement_id: str | None = None
    amount: Decimal
    tip_amount: Decimal
    currency: str
    method: PaymentMethod
    provider: str
    paid_at: datetime | None = None
    issued_at: datetime
    template_version: str
