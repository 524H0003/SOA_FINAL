"""OrderSummary projection returned by Order Service."""

from pydantic import BaseModel, ConfigDict


class OrderSummary(BaseModel):
    """Minimal Order projection used for UC-007 and UC-011 session checks."""

    id: str
    status: str
    payment_succeeded: bool = False

    model_config = ConfigDict(extra="ignore")
