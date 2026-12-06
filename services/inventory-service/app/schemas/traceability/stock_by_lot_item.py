"""Stock-by-lot item schema."""

from datetime import datetime

from pydantic import BaseModel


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
