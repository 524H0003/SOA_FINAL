"""PrepTemplateUpsertRequest schema for PUT /api/v1/shelf-life/prep-templates (UC-038)."""

from pydantic import BaseModel, ConfigDict, Field


class PrepTemplateUpsertRequest(BaseModel):
    """Payload to create or update a kitchen prep batch template."""

    template_id: str | None = Field(default=None, min_length=1, max_length=36)
    code: str | None = Field(default=None, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)
    source_ingredient_id: str | None = Field(default=None, max_length=36)
    unit: str = Field(..., min_length=1, max_length=20)
    prep_shelf_life_hours: int = Field(..., gt=0)
    storage_condition: str = Field(default="0–5°C", min_length=1, max_length=100)
    is_active: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
