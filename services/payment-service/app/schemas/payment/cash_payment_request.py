"""CashPaymentRequest schema for UC-030 counter cash confirmation."""

from decimal import Decimal

from pydantic import BaseModel, Field


class CashPaymentRequest(BaseModel):
    """Cashier confirmation payload verifying sufficient cash received (UC-030)."""

    attempt_id: str | None = None
    order_id: str | None = None
    cash_received: Decimal = Field(..., ge=Decimal("0"))
