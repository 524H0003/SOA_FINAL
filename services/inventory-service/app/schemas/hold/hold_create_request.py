"""HoldCreateRequest schema for POST /api/v1/holds (UC-026)."""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.hold.hold_dish_item_input import HoldDishItemInput


class HoldCreateRequest(BaseModel):
    """Order Service payload requesting atomic BOM ingredient reservation."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    order_id: str = Field(..., min_length=1, max_length=36)
    quote_version: int = Field(default=1, ge=1)
    ttl_minutes: int | None = Field(default=None, ge=1, le=240)
    items: list[HoldDishItemInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
