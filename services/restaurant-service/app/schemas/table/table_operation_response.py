"""TableOperationResponse schema."""

from datetime import datetime

from app.models.table_operation_type import TableOperationType
from pydantic import BaseModel, ConfigDict


class TableOperationResponse(BaseModel):
    """Serialized table operation audit record."""

    id: str
    table_id: str
    target_table_id: str | None = None
    operation_type: TableOperationType
    session_id: str | None = None
    operated_by: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
