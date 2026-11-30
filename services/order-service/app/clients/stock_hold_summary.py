"""StockHoldSummary DTO returned by InventoryClient for UC-013..017."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class StockHoldSummary(BaseModel):
    """Minimal grouped stock hold metadata from Inventory Service."""

    hold_id: str
    order_id: str
    quote_version: int = 1
    status: str
    expires_at: datetime | None = None

    model_config = ConfigDict(extra="ignore")
