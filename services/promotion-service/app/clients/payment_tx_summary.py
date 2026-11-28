"""PaymentTxSummary DTO returned by PaymentClient for UC-041."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class PaymentTxSummary(BaseModel):
    """Minimal settled payment transaction record."""

    id: str
    order_id: str
    amount: Decimal = Decimal("0.00")
    tip_amount: Decimal = Decimal("0.00")
    status: str
    completed_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(extra="ignore")
