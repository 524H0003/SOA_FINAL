"""LabelTemplateConfigRequest schema for PUT /api/v1/shelf-life/label-config (UC-039)."""

from pydantic import BaseModel, ConfigDict, Field


class LabelTemplateConfigRequest(BaseModel):
    """Thermal label layout configuration payload."""

    header_title: str = Field(..., min_length=1, max_length=255)
    show_type_badge: bool = Field(default=True)
    show_started_at: bool = Field(default=True)
    show_created_by: bool = Field(default=True)
    storage_note: str | None = Field(default=None, max_length=500)

    model_config = ConfigDict(extra="forbid")
