"""TableResponse schema including active session metadata."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.table_status import TableStatus


class TableResponse(BaseModel):
    """Serialized dining table with QR token and optional active session ID."""

    id: str
    branch_id: str
    table_number: str
    area_name: str
    qr_token: str
    capacity: int
    status: TableStatus
    active_session_id: str | None = None
    active_session_qr_token: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
