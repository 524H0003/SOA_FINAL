"""PaymentResultConfirmRequest schema for UC-032 result verification & reconciliation."""

from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.payment_status import PaymentStatus


class PaymentResultConfirmRequest(BaseModel):
    """Evidence payload to finalize an attempt as SUCCEEDED, FAILED, or RECONCILING."""

    attempt_id: str = Field(..., min_length=1, max_length=36)
    status: PaymentStatus
    gateway_ref: str | None = Field(default=None, max_length=255)
    amount_received: Decimal | None = Field(default=None, ge=Decimal("0"))
    currency: str = Field(default="VND", max_length=3)
    verified_by: str = Field(default="gateway_webhook", max_length=50)
    gateway_response: dict[str, object] = Field(default_factory=dict)
