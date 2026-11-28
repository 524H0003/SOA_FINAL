"""StocktakeCreateRequest schema for POST /api/v1/stocktakes (UC-024)."""

from pydantic import BaseModel, ConfigDict, Field


class StocktakeCreateRequest(BaseModel):
    """Payload to open a branch warehouse stocktake session and snapshot book balances."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    summary: str | None = Field(default=None, max_length=1000)

    model_config = ConfigDict(extra="forbid")
