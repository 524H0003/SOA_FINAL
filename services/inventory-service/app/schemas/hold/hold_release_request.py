"""HoldReleaseRequest definition."""

from pydantic import BaseModel, Field


class HoldReleaseRequest(BaseModel):
    """Request to release a hold."""

    hold_id: str = Field(..., examples=["hold-123"])
    reason: str = Field(..., examples=["payment_failed"])
