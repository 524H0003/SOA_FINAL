"""TableSessionCloseRequest schema for POST /api/v1/table-sessions/close (UC-012)."""

from pydantic import BaseModel, ConfigDict, Field


class TableSessionCloseRequest(BaseModel):
    """Payload to close an open dining session after verifying settlement."""

    session_id: str = Field(..., min_length=1, max_length=36)

    model_config = ConfigDict(extra="forbid")
