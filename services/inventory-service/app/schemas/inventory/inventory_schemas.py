"""Inventory Schemas module."""

from decimal import Decimal

from pydantic import BaseModel, Field


class InventoryCreateRequest(BaseModel):
    """Request to create a new inventory record."""

    warehouse_id: str = Field(..., examples=["warehouse-123"])
    ingredient_id: str = Field(..., examples=["ingredient-123"])
    quantity: Decimal = Field(..., examples=[Decimal("100")])
    unit: str = Field("kg", examples=["kg"])
    min_threshold: Decimal = Field(Decimal("10"), examples=[Decimal("10")])
    max_threshold: Decimal = Field(Decimal("1000"), examples=[Decimal("1000")])
