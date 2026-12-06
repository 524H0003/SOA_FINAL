"""PrepTemplateResponse schema for UC-038."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class PrepTemplateResponse(BaseModel):
    """Serialized semi-finished prep batch template."""

    id: str
    code: str | None = None
    name: str
    source_ingredient_id: str | None = None
    unit: str
    prep_shelf_life_hours: int
    storage_condition: str = "0-5°C"
    is_active: bool
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
