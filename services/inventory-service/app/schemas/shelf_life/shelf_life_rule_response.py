"""ShelfLifeRuleResponse schema for UC-039."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.shelf_life_item_type import ShelfLifeItemType


class ShelfLifeRuleResponse(BaseModel):
    """Serialized secondary shelf-life rule."""

    id: str
    ingredient_id: str
    item_type: ShelfLifeItemType
    shelf_life_hours: int
    storage_condition: str
    is_active: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
