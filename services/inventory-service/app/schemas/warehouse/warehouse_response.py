"""WarehouseResponse schema for UC-019."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class WarehouseResponse(BaseModel):
    """Serialized branch warehouse record."""

    id: str
    branch_id: str
    name: str
    storage_type: str
    location: str | None = None
    is_default: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
