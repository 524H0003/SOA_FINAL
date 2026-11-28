"""TableSessionResponse schema."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.table_session_status import TableSessionStatus


class TableSessionResponse(BaseModel):
    """Serialized dining table session with anti-IDOR qr_token and round counter."""

    id: str
    table_id: str
    branch_id: str
    qr_token: str
    round_count: int
    opened_by: str
    opened_at: datetime
    closed_at: datetime | None = None
    status: TableSessionStatus
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
