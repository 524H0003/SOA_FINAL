"""OrderLineDeliverRequest schema for POST /api/v1/orders/{id}/deliver (UC-018)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderLineDeliverRequest(BaseModel):
    """Waiter payload marking one ready dish line (or all ready lines) delivered."""

    line_index: int | None = Field(default=None, ge=0)

    model_config = ConfigDict(extra="forbid")
