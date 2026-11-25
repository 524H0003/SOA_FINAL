"""WarehouseUpdateRequest definition."""

from pydantic import BaseModel, Field


class WarehouseUpdateRequest(BaseModel):
    """Request to update a warehouse."""

    code: str | None = Field(None, min_length=1, max_length=50, examples=["WH001"])
    name: str | None = Field(None, min_length=1, max_length=100, examples=["Main Warehouse"])
    branch_id: str | None = Field(None, examples=["branch-123"])
    description: str | None = Field(None, examples=["Central storage facility"])
