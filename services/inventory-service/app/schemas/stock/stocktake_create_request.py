"""StocktakeCreateRequest schema for POST /api/v1/stocktakes (UC-023)."""

from pydantic import BaseModel, ConfigDict, Field

from app.models.warehouse_type import WarehouseType


class StocktakeCreateRequest(BaseModel):
    """Payload to open a branch warehouse stocktake session and snapshot book balances."""

    branch_id: str = Field(..., min_length=1, max_length=36)
    warehouse_type: WarehouseType | None = Field(default=None)
    summary: str | None = Field(default=None, max_length=1000)

    model_config = ConfigDict(extra="forbid")
