"""Response schema for stock by lot."""

from pydantic import BaseModel, Field

from app.schemas.traceability.stock_by_lot_item import StockByLotItem


class StockByLotResponse(BaseModel):
    """Response for stock by lot endpoint."""

    lot_no: str
    stocks: list[StockByLotItem] = Field(default_factory=list)
