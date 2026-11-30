"""PaymentStatusSummary DTO for UC-027 conditional hold expiry."""

from pydantic import BaseModel, ConfigDict


class PaymentStatusSummary(BaseModel):
    """Minimal payment transaction status returned by Payment Service."""

    id: str
    order_id: str
    status: str

    model_config = ConfigDict(extra="ignore")
