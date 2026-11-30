"""MenuItemDetail DTO returned by RestaurantClient for UC-012 and UC-013."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.clients.menu_item_modifier_detail import MenuItemModifierDetail


class MenuItemDetail(BaseModel):
    """Dish price, station, availability, and modifier snapshot from Restaurant Service."""

    id: str
    name: str
    station: str = "HOT_POT"
    price: Decimal
    state: str = "AVAILABLE"
    is_available: bool = True
    modifiers: list[MenuItemModifierDetail] = Field(default_factory=list)

    model_config = ConfigDict(extra="ignore")
