"""MenuItemModifierDetail DTO returned inside MenuItemDetail by RestaurantClient."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class MenuItemModifierDetail(BaseModel):
    """Menu item modifier pricing and BOM multiplier metadata."""

    name: str
    quantity_factor: Decimal = Decimal("1.00")
    price_delta: Decimal = Decimal("0.00")
    is_active: bool = True

    model_config = ConfigDict(extra="ignore")
