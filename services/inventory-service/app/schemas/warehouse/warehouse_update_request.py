"""WarehouseUpdateRequest schema for PATCH /api/v1/warehouses/{id} (UC-020)."""

from pydantic import BaseModel, ConfigDict, Field


class WarehouseUpdateRequest(BaseModel):
    """Partial update payload for a branch warehouse."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    storage_type: str | None = Field(default=None, min_length=1, max_length=50)
    location: str | None = Field(default=None, max_length=500)
    is_default: bool | None = Field(default=None)
    is_active: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
