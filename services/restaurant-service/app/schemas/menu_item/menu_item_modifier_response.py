"""MenuItemModifierResponse schema."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class MenuItemModifierResponse(BaseModel):
    """Serialized menu item modifier."""

    id: str
    menu_item_id: str
    name: str
    quantity_factor: Decimal
    price_delta: Decimal
    is_active: bool

    model_config = ConfigDict(from_attributes=True)
