"""PaymentResultResponse schema returned by UC-030 and UC-031 confirmation endpoints."""

from datetime import datetime

from pydantic import BaseModel

from app.models.payment_status import PaymentStatus


class PaymentResultResponse(BaseModel):
    """Verified final payment outcome including issued receipt and optional session close."""

    id: str
    attempt_id: str
    status: PaymentStatus
    paid_at: datetime | None = None
    verified_by: str
    receipt_no: str | None = None
    gateway_response: dict[str, object]
    already_processed: bool = False
    session_closed: bool | None = None
    warning: str | None = None
