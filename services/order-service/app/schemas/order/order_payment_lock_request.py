"""OrderPaymentLockRequest schema for Payment Service UC-028 order locking."""

from pydantic import BaseModel, ConfigDict, Field


class OrderPaymentLockRequest(BaseModel):
    """Optional quote version check when locking an order for payment."""

    quote_version: int | None = Field(default=None, ge=1)

    model_config = ConfigDict(extra="forbid")
