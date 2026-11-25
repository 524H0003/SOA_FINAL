"""InventoryUpdateRequest definition."""

from decimal import Decimal

from pydantic import BaseModel, Field


class InventoryUpdateRequest(BaseModel):
    """Request to update an inventory record."""

    quantity: Decimal | None = Field(None, examples=[Decimal("100")])
    unit: str | None = Field(None, examples=["kg"])
    min_threshold: Decimal | None = Field(None, examples=[Decimal("10")])
    max_threshold: Decimal | None = Field(None, examples=[Decimal("1000")])
