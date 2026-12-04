"""StockQueryResponse schema for GET /api/v1/stock (UC-025)."""

from app.schemas.stock.stock_item_response import StockItemResponse
from pydantic import BaseModel


class StockQueryResponse(BaseModel):
    """Branch stock summary including low-stock counter."""

    branch_id: str
    warehouse_id: str
    total_items: int
    low_stock_count: int
    items: list[StockItemResponse]
