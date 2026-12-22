"""StocktakeCountsRequest schema for POST /api/v1/stocktakes/{id}/counts (UC-023)."""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.stock.stocktake_count_line_input import StocktakeCountLineInput


class StocktakeCountsRequest(BaseModel):
    """Batch physical count entries for an open stocktake session."""

    counts: list[StocktakeCountLineInput] = Field(..., min_length=1)

    model_config = ConfigDict(extra="forbid")
