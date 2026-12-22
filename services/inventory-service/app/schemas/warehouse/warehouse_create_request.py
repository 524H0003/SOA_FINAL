"""WarehouseCreateRequest schema for POST /api/v1/warehouses (UC-019)."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.warehouse_type import WarehouseType


class WarehouseCreateRequest(BaseModel):
    """Payload to create a branch warehouse."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    name: str = Field(..., min_length=1, max_length=255)
    warehouse_type: WarehouseType = Field(default=WarehouseType.MAIN)
    parent_warehouse_id: str | None = Field(default=None, max_length=36)
    storage_type: str = Field(default="GENERAL", min_length=1, max_length=50)
    location: str | None = Field(default=None, max_length=500)
    is_default: bool = Field(default=True)

    model_config = ConfigDict(extra="forbid")
