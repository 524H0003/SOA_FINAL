"""TableSessionCloseRequest definition."""

from pydantic import BaseModel, Field


class TableSessionCloseRequest(BaseModel):
    """Request to close a table session."""

    closed_by: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
