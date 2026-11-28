"""PaymentTransactionSummary DTO returned by PaymentClient for UC-015..017."""

from pydantic import BaseModel, ConfigDict


class PaymentTransactionSummary(BaseModel):
    """Minimal payment transaction status returned by Payment Service."""

    id: str
    order_id: str
    status: str

    model_config = ConfigDict(extra="ignore")
