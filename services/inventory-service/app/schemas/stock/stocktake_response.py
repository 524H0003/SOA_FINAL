"""StocktakeResponse schema for UC-023 stocktake history and reconciliation."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict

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
    status: StocktakeStatus
    closed_by: str | None = None
    closed_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)
