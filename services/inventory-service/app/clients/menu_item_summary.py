"""MenuItemSummary DTO returned by RestaurantClient for UC-021 BOM verification."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class MenuItemSummary(BaseModel):
    """Minimal menu item payload returned by GET /api/v1/menu-items/{itemId}."""

    id: str
    name: str
    price: Decimal = Decimal("0")
    is_available: bool = True

    model_config = ConfigDict(extra="ignore")
