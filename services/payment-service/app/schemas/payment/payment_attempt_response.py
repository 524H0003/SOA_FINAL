"""PaymentAttemptResponse schema for UC-029..UC-033 and UC-045."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus


class PaymentAttemptResponse(BaseModel):
    """Serialized payment attempt including optional VietQR guidance and settlement flags."""

    id: str
    order_id: str
    settlement_id: str | None = None
    branch_id: str
    session_id: str | None = None
    quote_version: int
    amount: Decimal
    tip_amount: Decimal
    currency: str
    method: PaymentMethod
    gateway_config_id: str | None = None
    provider: str
    reference_code: str
    idempotency_key: str
    status: PaymentStatus
    gateway_ref: str | None = None
    qr_url: str | None = None
    bank_code: str | None = None
    account_number: str | None = None
    account_name: str | None = None
    session_closed: bool | None = None
    warning: str | None = None
    created_at: datetime
    completed_at: datetime | None = None
