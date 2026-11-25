"""TableSessionOpenRequest definition."""

from pydantic import BaseModel, Field


class TableSessionOpenRequest(BaseModel):
    """Request to open a table session."""

    table_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
    opened_by: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
