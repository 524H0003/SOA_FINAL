"""Typed dictionary for a stock-by-lot item."""

from typing import TypedDict


class StockByLotItemDict(TypedDict):
    """Stock-by-lot item returned by traceability queries."""

    lot_no: str
    ingredient_id: str
    ingredient_name: str | None
    warehouse_id: str
    warehouse_name: str | None
    warehouse_type: str | None
    branch_id: str | None
    quantity_on_hand: float
    reserved_quantity: float
    available_quantity: float
    primary_expiry_date: str | None
