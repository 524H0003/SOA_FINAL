"""WarehouseUpdateRequest schema for PATCH /api/v1/warehouses/{id} (UC-019)."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.warehouse_type import WarehouseType


class WarehouseUpdateRequest(BaseModel):
    """Partial update payload for a branch warehouse."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    warehouse_type: WarehouseType | None = Field(default=None)
    parent_warehouse_id: str | None = Field(default=None, max_length=36)
    storage_type: str | None = Field(default=None, min_length=1, max_length=50)
    location: str | None = Field(default=None, max_length=500)
    is_default: bool | None = Field(default=None)
    is_active: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
