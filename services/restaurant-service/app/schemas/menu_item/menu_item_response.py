"""MenuItemResponse schema returning dish details, SOP steps, version, and modifiers."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.kitchen_station import KitchenStation
from app.models.menu_item_badge import MenuItemBadge
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_modifier_response import MenuItemModifierResponse


class MenuItemResponse(BaseModel):
    """Serialized menu item with active modifiers and SOP instructions."""

    id: str
    category_id: str
    name: str
    description: str | None = None
    station: KitchenStation
    price: Decimal
    prep_time_minutes: int
    image_url: str | None = None
    badge: MenuItemBadge | None = None
    recipe_steps: list[str] = Field(default_factory=list)
    state: MenuItemState
    is_available: bool
    version: int
    modifiers: list[MenuItemModifierResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
