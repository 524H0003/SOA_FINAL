"""DailyStockAvailabilityResponse schema for KDS and Order stock availability."""

from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class DailyStockAvailabilityResponse(BaseModel):
    """Serialized per-dish shift stock availability."""

    id: str
    branch_id: str
    shift_date: date
    menu_item_id: str
    max_servings: int
    main_max_servings: int = 0
    is_low_stock: bool
    needs_replenishment: bool = False
    is_available: bool
    limiting_ingredient_id: str | None = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
