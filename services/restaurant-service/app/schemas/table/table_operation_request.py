"""TableOperationRequest schema for MERGE, TRANSFER, and SPLIT table operations."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.table_operation_type import TableOperationType


class TableOperationRequest(BaseModel):
    """Payload to record and execute a table merge, transfer, or split."""

    table_id: str = Field(..., min_length=1, max_length=36)
    target_table_id: str | None = Field(default=None, min_length=1, max_length=36)
    operation_type: TableOperationType

    model_config = ConfigDict(extra="forbid")
