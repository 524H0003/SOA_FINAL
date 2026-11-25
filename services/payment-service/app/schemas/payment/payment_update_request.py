"""Payment update request schema."""

from pydantic import BaseModel, Field

from app.models.payment_status import PaymentStatus


class PaymentUpdateRequest(BaseModel):
    """Request to update payment status."""

    status: PaymentStatus = Field(..., examples=[PaymentStatus.COMPLETED])
    transaction_id: str | None = Field(None, examples=["txn_abc123"])
