"""BranchResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.branch_status import BranchStatus


class BranchResponse(BaseModel):
    """Branch response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    name: str = Field(..., json_schema_extra={"example": "Branch 1"})
    address: str | None = Field(None, json_schema_extra={"example": "123 Main Street"})
    phone: str | None = Field(None, json_schema_extra={"example": "0901234567"})
    status: BranchStatus = Field(..., json_schema_extra={"example": BranchStatus.OPEN})
    restaurant_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
