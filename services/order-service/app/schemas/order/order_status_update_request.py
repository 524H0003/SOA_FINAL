"""OrderStatusUpdateRequest definition."""

from pydantic import BaseModel, Field


class OrderStatusUpdateRequest(BaseModel):
    """Request to update order status."""

    status: str = Field(..., examples=["confirmed"])
