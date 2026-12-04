"""StocktakeCountsRequest schema for POST /api/v1/stocktakes/{id}/counts (UC-023)."""

from app.schemas.stock.stocktake_count_line_input import StocktakeCountLineInput
from pydantic import BaseModel, ConfigDict, Field


class StocktakeCountsRequest(BaseModel):
    """Batch physical count entries for an open stocktake session."""

    counts: list[StocktakeCountLineInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
