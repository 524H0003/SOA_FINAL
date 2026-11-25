"""InventoryResponse definition."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class InventoryResponse(BaseModel):
    """Inventory response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity: Decimal = Field(..., examples=[Decimal("100")])
    reserved_quantity: Decimal = Field(..., examples=[Decimal("0")])
    unit: str = Field(..., examples=["kg"])
    min_threshold: Decimal = Field(..., examples=[Decimal("10")])
    max_threshold: Decimal = Field(..., examples=[Decimal("1000")])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
