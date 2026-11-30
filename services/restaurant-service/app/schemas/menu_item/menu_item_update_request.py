"""MenuItemUpdateRequest schema for UC-008 (IT_ADMIN full edit; MANAGER availability toggle)."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.kitchen_station import KitchenStation
from app.models.menu_item_badge import MenuItemBadge
from app.models.menu_item_state import MenuItemState
from app.schemas.menu_item.menu_item_modifier_input import MenuItemModifierInput


class MenuItemUpdateRequest(BaseModel):
    """Partial update payload for PATCH /api/v1/menu-items/{itemId}."""

    category_id: str | None = Field(default=None, min_length=1, max_length=36)
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None)
    station: KitchenStation | None = Field(default=None)
    price: Decimal | None = Field(default=None, ge=Decimal("0"))
    prep_time_minutes: int | None = Field(default=None, ge=0)
    image_key: str | None = Field(default=None)
    image_url: str | None = Field(default=None)
    badge: MenuItemBadge | None = Field(default=None)
    recipe_steps: list[str] | None = Field(default=None)
    state: MenuItemState | None = Field(default=None)
    is_available: bool | None = Field(default=None)
    modifiers: list[MenuItemModifierInput] | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
