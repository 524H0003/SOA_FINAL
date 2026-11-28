"""TableSessionOpenRequest schema for POST /api/v1/table-sessions/open (UC-011)."""

from pydantic import BaseModel, ConfigDict, Field


class TableSessionOpenRequest(BaseModel):
    """Payload to open a dining session (opened_by is derived from authenticated session)."""

    table_id: str = Field(..., min_length=1, max_length=36)
    branch_id: str = Field(..., min_length=1, max_length=36)
    idempotent: bool = Field(default=False)

    model_config = ConfigDict(extra="forbid")
