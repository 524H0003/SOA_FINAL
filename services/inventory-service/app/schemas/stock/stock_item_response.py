"""StockItemResponse schema representing physical, reserved, available, and low-stock alert."""

from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel


class StockItemResponse(BaseModel):
    """Single stock line returned by UC-025 stock query."""

    stock_id: str
    warehouse_id: str
    branch_id: str
    ingredient_id: str
    ingredient_name: str
    category: str
    unit: str
    physical: Decimal
    reserved: Decimal
    available: Decimal
    min_threshold: Decimal
    is_low_stock: bool
    primary_expiry_date: date | None = None
    version: int
    updated_at: datetime
