"""OrderItemResponse schema for UC-013, UC-017, and UC-018 KDS lines."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.kitchen_station import KitchenStation


class OrderItemResponse(BaseModel):
    """Serialized order line item including station, modifier factor, and KDS ready state."""

    id: str
    order_id: str
    menu_item_id: str
    menu_item_name: str
    station: KitchenStation
    modifier_name: str | None = None
    quantity_factor: Decimal
    quantity: int
    unit_price: Decimal
    item_note: str | None = None
    is_ready: bool
    status: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
