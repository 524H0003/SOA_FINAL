"""HoldConsumeRequest definition."""

from pydantic import BaseModel, Field


class HoldConsumeRequest(BaseModel):
    """Request to consume a hold."""

    hold_id: str = Field(..., examples=["hold-123"])
