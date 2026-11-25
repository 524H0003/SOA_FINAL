"""TableUpdateRequest definition."""

from pydantic import BaseModel, Field

from app.models.table_status import TableStatus


class TableUpdateRequest(BaseModel):
    """Request to update a table."""

    number: str | None = Field(
        None, min_length=1, max_length=20, json_schema_extra={"example": "T01"}
    )
    capacity: int | None = Field(None, ge=1, json_schema_extra={"example": 4})
    status: TableStatus | None = Field(None, json_schema_extra={"example": TableStatus.AVAILABLE})
