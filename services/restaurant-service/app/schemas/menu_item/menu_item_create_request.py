"""MenuItemCreateRequest schema for UC-008."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.kitchen_station import KitchenStation
from app.models.menu_item_badge import MenuItemBadge
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_modifier_input import MenuItemModifierInput


class MenuItemCreateRequest(BaseModel):
    """Payload for IT_ADMIN creating a dish with price, station, badge, SOP, and modifiers."""

    category_id: str = Field(..., min_length=1, max_length=36)
    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(default=None)
    station: KitchenStation = Field(default=KitchenStation.HOT_POT)
    price: Decimal = Field(..., ge=Decimal("0"))
    prep_time_minutes: int = Field(default=15, ge=0)
    image_key: str | None = Field(default=None)
    image_url: str | None = Field(default=None)
    badge: MenuItemBadge | None = Field(default=None)
    recipe_steps: list[str] = Field(default_factory=list)
    state: MenuItemState = Field(default=MenuItemState.AVAILABLE)
    is_available: bool = Field(default=True)
    modifiers: list[MenuItemModifierInput] = Field(default_factory=list)

    model_config = ConfigDict(extra="forbid")
