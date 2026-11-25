"""WarehouseResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class WarehouseResponse(BaseModel):
    """Warehouse response schema."""

    id: str = Field(..., examples=["e5f6a7b8-c9d0-1234-efab-567890123456"])
    code: str = Field(..., examples=["WH001"])
    name: str = Field(..., examples=["Main Warehouse"])
    branch_id: str = Field(..., examples=["branch-123"])
    description: str | None = Field(None, examples=["Central storage facility"])
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
