"""SessionSettlementResponse schema for UC-044 session settlement."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.payment_status import PaymentStatus
from app.schemas.payment.payment_attempt_response import PaymentAttemptResponse


class SessionSettlementResponse(BaseModel):
    """Consolidated table session settlement separating food_total and tip_amount (BR-023)."""

    id: str
    session_id: str
    branch_id: str
    order_ids: list[str]
    food_total: Decimal
    tip_amount: Decimal
    payable_total: Decimal
    close_session: bool
    status: PaymentStatus
    attempt: PaymentAttemptResponse
    created_at: datetime
    completed_at: datetime | None = None
