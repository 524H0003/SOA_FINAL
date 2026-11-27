"""SePay QR creation response schema."""

from decimal import Decimal

from pydantic import BaseModel

from app.models.payment_status import PaymentStatus


class SepayQrResponse(BaseModel):
    """Response containing VietQR image URL and tracking metadata."""

    payment_id: str
    order_id: str
    amount: Decimal
    reference_code: str
    qr_url: str
    bank_code: str
    account_number: str
    account_name: str
    status: PaymentStatus
