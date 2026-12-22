"""HoldDishItemInput schema for UC-026 BOM checkout reservation."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class HoldDishItemInput(BaseModel):
    """Menu dish quantity and modifier factor requested for atomic stock hold."""

    menu_item_id: str = Field(..., min_length=1, max_length=36)
    quantity: int = Field(..., ge=1)
    quantity_factor: Decimal = Field(default=Decimal("1.0000"), gt=Decimal("0"))

    model_config = ConfigDict(extra="forbid")
