"""HoldConfirmRequest definition."""

from pydantic import BaseModel, Field


class HoldConfirmRequest(BaseModel):
    """Request to confirm a hold."""

    hold_id: str = Field(..., examples=["hold-123"])
