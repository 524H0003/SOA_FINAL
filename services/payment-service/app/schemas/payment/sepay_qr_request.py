"""SePay QR creation request schema."""

from decimal import Decimal

from pydantic import BaseModel, Field


class SepayQrRequest(BaseModel):
    """Payload to create a SePay VietQR payment attempt."""

    order_id: str = Field(..., min_length=1, max_length=64)
    amount: Decimal = Field(..., gt=0)
