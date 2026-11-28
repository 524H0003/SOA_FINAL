"""PrepTemplateResponse schema for UC-039."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PrepTemplateResponse(BaseModel):
    """Serialized semi-finished prep batch template."""

    id: str
    name: str
    source_ingredient_id: str
    unit: str
    prep_shelf_life_hours: int
    is_active: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
