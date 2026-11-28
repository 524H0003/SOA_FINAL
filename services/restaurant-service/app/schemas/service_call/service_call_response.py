"""ServiceCallResponse schema for UC-044."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ServiceCallResponse(BaseModel):
    """Serialized customer table service call."""

    id: str
    branch_id: str
    session_id: str
    table_number: str
    request_type: str
    resolved: bool
    resolved_by: str | None = None
    resolved_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
