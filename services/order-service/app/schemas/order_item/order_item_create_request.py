"""OrderItemCreateRequest schema for POST /api/v1/orders/items (UC-013)."""

from pydantic import BaseModel, ConfigDict, Field


class OrderItemCreateRequest(BaseModel):
    """Payload to add a menu item to a dining order round."""

    order_id: str | None = Field(default=None, min_length=1, max_length=36)
    session_id: str | None = Field(default=None, min_length=1, max_length=36)
    branch_id: str | None = Field(default=None, min_length=1, max_length=36)
    table_id: str | None = Field(default=None, min_length=1, max_length=36)
    menu_item_id: str = Field(..., min_length=1, max_length=36)
    quantity: int = Field(..., ge=1, le=99)
    modifier_name: str | None = Field(default=None, max_length=100)
    item_note: str | None = Field(default=None, max_length=500)
    new_round: bool = Field(default=False)

    model_config = ConfigDict(extra="forbid")
