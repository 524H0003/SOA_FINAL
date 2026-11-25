"""TableResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.table_status import TableStatus


class TableResponse(BaseModel):
    """Table response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    number: str = Field(..., json_schema_extra={"example": "T01"})
    capacity: int = Field(..., json_schema_extra={"example": 4})
    status: TableStatus = Field(..., json_schema_extra={"example": TableStatus.AVAILABLE})
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
