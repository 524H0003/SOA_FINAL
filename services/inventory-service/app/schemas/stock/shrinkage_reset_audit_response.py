"""ShrinkageResetAuditResponse schema for accounting audit history."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class ShrinkageResetAuditResponse(BaseModel):
    """Serialized shrinkage reset audit log entry."""

    id: str
    stocktake_id: str | None = None
    warehouse_id: str
    previous_shrinkage_value: Decimal
    reason: str
    reset_by: str
    reset_at: datetime

    model_config = ConfigDict(from_attributes=True)
