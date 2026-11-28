"""PaymentAttemptSummary projection returned by Payment Service."""

from pydantic import BaseModel, ConfigDict


class PaymentAttemptSummary(BaseModel):
    """Minimal Payment attempt projection used for UC-012 close validation."""

    id: str
    status: str

    model_config = ConfigDict(extra="ignore")
