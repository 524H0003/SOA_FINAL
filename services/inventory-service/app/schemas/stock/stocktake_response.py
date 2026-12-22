"""StocktakeResponse schema for UC-023 stocktake history and reconciliation."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.models.stocktake_status import StocktakeStatus


class StocktakeResponse(BaseModel):
    """Serialized stocktake session with snapshot, recorded counts, and closing audit."""

    id: str
    warehouse_id: str
    counted_by: str
    counted_at: datetime
    total_items: int
    discrepancy_count: int
    summary: str | None = None
    snapshot_json: list[dict[str, object]]
    counts_json: list[dict[str, object]]
    pulled_receipts_json: list[dict[str, object]] = Field(default_factory=list)
    pulled_exports_json: list[dict[str, object]] = Field(default_factory=list)
    shrinkage_value: Decimal = Decimal("0.00")
    shrinkage_alert_threshold: Decimal = Decimal("50000000.00")
    shrinkage_alert_triggered: bool = False
    status: StocktakeStatus
    closed_by: str | None = None
    closed_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
