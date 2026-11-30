"""TipRecordResponse schema for UC-044 and UC-040 Tip Pool ledger."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class TipRecordResponse(BaseModel):
    """Single separated tip pool record (BR-023)."""

    id: str
    settlement_id: str | None = None
    attempt_id: str
    branch_id: str
    amount: Decimal
    currency: str
    recorded_at: datetime

    model_config = ConfigDict(from_attributes=True)
