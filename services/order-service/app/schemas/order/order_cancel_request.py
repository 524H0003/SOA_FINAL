"""OrderCancelRequest schema for POST /api/v1/orders/{orderId}/cancel (UC-016)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderCancelRequest(BaseModel):
    """Optional cancellation reason payload."""

    reason: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(extra="forbid")
