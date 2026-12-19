"""OrderDeliverRequest schema for per-line KDS dish delivery (UC-017)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderDeliverRequest(BaseModel):
    """Optional zero-based line index to deliver a single ready dish on an order."""

    line_index: int | None = Field(default=None, ge=0)

    model_config = ConfigDict(extra="forbid")
