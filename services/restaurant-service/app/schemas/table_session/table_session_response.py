"""TableSessionResponse definition."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.table_session_status import TableSessionStatus


class TableSessionResponse(BaseModel):
    """Table session response schema."""

    id: str = Field(..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"})
    table_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    opened_by: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    status: TableSessionStatus = Field(..., json_schema_extra={"example": TableSessionStatus.OPEN})
    opened_at: datetime
    closed_at: datetime | None = None
    closed_by: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
