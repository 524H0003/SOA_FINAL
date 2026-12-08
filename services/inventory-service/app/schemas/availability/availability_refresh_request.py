"""AvailabilityRefreshRequest schema for recomputing daily_stock_availability."""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class AvailabilityRefreshRequest(BaseModel):
    """Payload to compute or refresh shift availability cache from active BOMs."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    shift_date: date | None = None
    sync_menu: bool = True

    model_config = ConfigDict(extra="forbid")
