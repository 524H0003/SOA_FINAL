"""HoldResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class HoldResponse(BaseModel):
    """Hold response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    order_id: str = Field(..., examples=["order-123"])
    quantity_held: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    status: str = Field(..., examples=["active"])
    expires_at: datetime
    confirmed_at: datetime | None = None
    consumed_at: datetime | None = None
    released_at: datetime | None = None
    notes: str | None = Field(None, examples=["Hold for order #123"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
