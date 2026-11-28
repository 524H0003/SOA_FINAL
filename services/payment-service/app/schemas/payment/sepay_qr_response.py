"""SepayQrResponse schema returned by UC-030 POST /api/v1/payments/online."""

from decimal import Decimal

from pydantic import BaseModel

from app.models.payment_status import PaymentStatus


class SepayQrResponse(BaseModel):
    """VietQR payment instructions built strictly from server-side locked quote totals."""

    attempt_id: str
    order_id: str
    amount: Decimal
    tip_amount: Decimal
    currency: str
    reference_code: str
    qr_url: str
    bank_code: str
    account_number: str
    account_name: str
    status: PaymentStatus
