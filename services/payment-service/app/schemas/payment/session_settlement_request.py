"""SessionSettlementRequest schema for UC-044 consolidated session checkout & tip."""

from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.payment_method import PaymentMethod


class SessionSettlementRequest(BaseModel):
    """Payload to settle all unpaid orders of a table session with optional tip (UC-044)."""

    session_id: str = Field(..., min_length=1, max_length=36)
    method: PaymentMethod = PaymentMethod.ONLINE_SEPAY
    tip_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0"))
    close_session: bool = False
    provider: str | None = Field(default=None, max_length=50)
