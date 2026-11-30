"""StocktakeCloseRequest schema for POST /api/v1/stocktakes/{id}/close (UC-023)."""

from pydantic import BaseModel, ConfigDict, Field


class StocktakeCloseRequest(BaseModel):
    """Payload to finalize end-of-day stocktake closing and emit StockReconciled."""

    summary: str | None = Field(default=None, max_length=1000)

    model_config = ConfigDict(extra="forbid")
