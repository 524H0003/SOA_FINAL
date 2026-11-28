"""TableCreateRequest schema for UC-010."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.table_status import TableStatus


class TableCreateRequest(BaseModel):
    """Payload to declare a dining table under a branch and area."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    table_number: str = Field(..., min_length=1, max_length=20)
    area_name: str = Field(default="Main Hall", min_length=1, max_length=100)
    capacity: int = Field(default=4, ge=1, le=50)
    status: TableStatus = Field(default=TableStatus.AVAILABLE)

    model_config = ConfigDict(extra="forbid")
