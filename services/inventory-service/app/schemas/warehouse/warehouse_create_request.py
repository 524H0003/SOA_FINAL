"""WarehouseCreateRequest definition."""

from pydantic import BaseModel, Field


class WarehouseCreateRequest(BaseModel):
    """Request to create a new warehouse."""

    code: str = Field(..., min_length=1, max_length=50, examples=["WH001"])
    name: str = Field(..., min_length=1, max_length=100, examples=["Main Warehouse"])
    branch_id: str = Field(..., examples=["branch-123"])
    description: str | None = Field(None, examples=["Central storage facility"])
