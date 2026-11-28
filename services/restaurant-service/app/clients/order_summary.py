"""OrderSummary projection returned by Order Service."""

from pydantic import BaseModel, ConfigDict


class OrderSummary(BaseModel):
    """Minimal Order projection used for UC-008 and UC-012 session checks."""

    id: str
    status: str

    model_config = ConfigDict(extra="ignore")
