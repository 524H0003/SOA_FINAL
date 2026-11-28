"""TableUpdateRequest schema for UC-010."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.table_status import TableStatus


class TableUpdateRequest(BaseModel):
    """Partial update payload for PATCH /api/v1/tables/{tableId}."""

    table_number: str | None = Field(default=None, min_length=1, max_length=20)
    area_name: str | None = Field(default=None, min_length=1, max_length=100)
    capacity: int | None = Field(default=None, ge=1, le=50)
    status: TableStatus | None = Field(default=None)
    regenerate_qr: bool = Field(default=False)

    model_config = ConfigDict(extra="forbid")
