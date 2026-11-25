"""TableCreateRequest definition."""

from pydantic import BaseModel, Field


class TableCreateRequest(BaseModel):
    """Request to create a new table."""

    number: str = Field(..., min_length=1, max_length=20, json_schema_extra={"example": "T01"})
    capacity: int = Field(4, ge=1, json_schema_extra={"example": 4})
    branch_id: str = Field(
        ..., json_schema_extra={"example": "e5f6a7b8-c9d0-1234-efab-567890123456"}
    )
