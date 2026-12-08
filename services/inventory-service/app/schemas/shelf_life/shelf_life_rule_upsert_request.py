"""ShelfLifeRuleUpsertRequest schema for PUT /api/v1/shelf-life/rules (UC-038)."""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from app.models.shelf_life_item_type import ShelfLifeItemType


class ShelfLifeRuleUpsertRequest(BaseModel):
    """Payload to create or update secondary shelf-life rule for an ingredient."""

    ingredient_id: str = Field(..., min_length=1, max_length=36)
    item_type: ShelfLifeItemType = Field(default=ShelfLifeItemType.RAW_OPENED)
    shelf_life_hours: int = Field(..., gt=0)
    storage_condition: str = Field(default="CHILLED", min_length=1, max_length=100)
    is_active: bool = Field(default=True)
    primary_expiry_date: date | None = Field(default=None)
    specification: str | None = Field(default=None, max_length=255)
    usage_instructions: str | None = Field(default=None)
    image_url: str | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
