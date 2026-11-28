"""LabelTemplateConfigResponse schema for UC-039."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class LabelTemplateConfigResponse(BaseModel):
    """Serialized thermal label layout configuration."""

    id: str
    header_title: str
    show_type_badge: bool
    show_started_at: bool
    show_created_by: bool
    storage_note: str | None = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
