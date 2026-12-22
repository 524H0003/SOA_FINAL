"""OrderLineReadyRequest schema for PATCH /api/v1/orders/{id}/lines/{idx}/ready (UC-017)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderLineReadyRequest(BaseModel):
    """KDS toggle payload for marking an individual dish line ready or pending."""

    is_ready: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
