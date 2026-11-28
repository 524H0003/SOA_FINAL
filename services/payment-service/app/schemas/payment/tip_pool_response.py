"""TipPoolResponse schema for GET /api/v1/payments/tips (UC-045, UC-041)."""

from decimal import Decimal

from pydantic import BaseModel, Field

from app.schemas.payment.tip_record_response import TipRecordResponse


class TipPoolResponse(BaseModel):
    """Tip Pool ledger summary separated from food revenue (BR-023)."""

    branch_id: str | None = None
    total_tips: Decimal
    count: int
    records: list[TipRecordResponse] = Field(default_factory=list)
