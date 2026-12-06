"""Stock by lot response schema."""

from datetime import datetime

from pydantic import BaseModel, Field


class StockByLotItem(BaseModel):
    """Single stock item for a lot."""

    lot_no: str
    ingredient_id: str
    ingredient_name: str | None = None
    warehouse_id: str
    warehouse_name: str | None = None
    warehouse_type: str | None = None
    branch_id: str | None = None
    quantity_on_hand: float
    reserved_quantity: float
    available_quantity: float
    primary_expiry_date: datetime | None = None


class StockByLotResponse(BaseModel):
    """Response for stock by lot endpoint."""

    lot_no: str
    stocks: list[StockByLotItem] = Field(default_factory=list)
