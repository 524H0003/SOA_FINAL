"""HoldCreateRequest definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field


class HoldCreateRequest(BaseModel):
    """Request to create a new hold."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    order_id: str = Field(..., examples=["order-123"])
    quantity_held: Decimal = Field(..., examples=[Decimal("10")])
    unit: str = Field(..., examples=["kg"])
    expires_at: datetime = Field(..., examples=["2024-12-31T23:59:59Z"])
