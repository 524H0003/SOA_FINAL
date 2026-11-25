"""Payment update request schema."""

from app.models.payment_status import PaymentStatus
from pydantic import BaseModel, Field


class PaymentUpdateRequest(BaseModel):
    """Request to update payment status."""

    status: PaymentStatus = Field(..., examples=[PaymentStatus.COMPLETED])
    transaction_id: str | None = Field(None, examples=["txn_abc123"])
