"""MonthlyShrinkageSummaryResponse schema for combined waste + stocktake VND meter."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.schemas.stock.shrinkage_reset_audit_response import ShrinkageResetAuditResponse


class MonthlyShrinkageSummaryResponse(BaseModel):
    """Branch-level monthly shrinkage rollup against ceiling threshold."""

    branch_id: str
    month_key: str
    waste_loss_value: Decimal
    stocktake_loss_value: Decimal
    total_shrinkage_value: Decimal
    ceiling_threshold: Decimal
    usage_percent: Decimal
    is_over_ceiling: bool
    can_reset_this_month: bool
    last_reset_at: datetime | None = None
    last_reset_by: str | None = None
    last_reset_reason: str | None = None
    audits: list[ShrinkageResetAuditResponse]
