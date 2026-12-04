"""TipPoolResponse schema for GET /api/v1/payments/tips (UC-044, UC-040)."""

from decimal import Decimal

from app.schemas.payment.tip_record_response import TipRecordResponse
from pydantic import BaseModel, Field


class TipPoolResponse(BaseModel):
    """Tip Pool ledger summary separated from food revenue (BR-023)."""

    branch_id: str | None = None
    total_tips: Decimal
    count: int
    records: list[TipRecordResponse] = Field(default_factory=list)
