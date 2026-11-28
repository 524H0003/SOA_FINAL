"""StockReceiptLineResponse schema for UC-022."""

from datetime import date
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class StockReceiptLineResponse(BaseModel):
    """Serialized received lot line."""

    id: str
    ingredient_id: str
    lot_no: str
    expiry_date: date
    received_qty: Decimal
    unit: str

    model_config = ConfigDict(from_attributes=True)
