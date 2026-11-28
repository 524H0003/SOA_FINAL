"""HoldActionRequest schema for protect, consume, and release operations (UC-028)."""

from pydantic import BaseModel, ConfigDict, Field


class HoldActionRequest(BaseModel):
    """Optional order/quote guard payload for hold state transitions."""

    order_id: str | None = Field(default=None, min_length=1, max_length=36)
    quote_version: int | None = Field(default=None, ge=1)
    reason: str | None = Field(default=None, max_length=255)

    model_config = ConfigDict(extra="forbid")
