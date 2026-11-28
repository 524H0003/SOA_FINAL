"""SePay webhook processing result schema."""

from pydantic import BaseModel


class SepayWebhookResult(BaseModel):
    """Result returned to SePay webhook caller."""

    success: bool
    payment_id: str | None = None
    status: str
    message: str
