"""TipRecordSummary DTO returned by PaymentClient for UC-040 Tip Pool aggregation."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class TipRecordSummary(BaseModel):
    """Single separated tip pool record from Payment Service (BR-023)."""

    id: str
    branch_id: str
    amount: Decimal = Decimal("0.00")
    recorded_at: datetime

    model_config = ConfigDict(extra="ignore")
