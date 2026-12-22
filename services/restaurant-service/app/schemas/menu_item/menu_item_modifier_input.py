"""MenuItemModifierInput schema for inline modifier configuration."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class MenuItemModifierInput(BaseModel):
    """Modifier definition supplied when creating or updating a menu item."""

    name: str = Field(..., min_length=1, max_length=100)
    quantity_factor: Decimal = Field(default=Decimal("1.00"), gt=Decimal("0"))
    price_delta: Decimal = Field(default=Decimal("0.00"))
    is_active: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
