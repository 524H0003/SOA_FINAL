"""WarehouseCreateRequest schema for POST /api/v1/warehouses (UC-019)."""

from pydantic import BaseModel, ConfigDict, Field


class WarehouseCreateRequest(BaseModel):
    """Payload to create a branch warehouse."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    name: str = Field(..., min_length=1, max_length=255)
    storage_type: str = Field(default="GENERAL", min_length=1, max_length=50)
    location: str | None = Field(default=None, max_length=500)
    is_default: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
