"""WasteDisposalResponse schema for UC-039."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class WasteDisposalResponse(BaseModel):
    """Serialized waste disposal voucher linked to its StockLedger debit."""

    id: str
    warehouse_id: str
    ingredient_id: str
    ledger_id: str
    quantity: Decimal
    unit_cost: Decimal = Decimal("0.0000")
    loss_value: Decimal = Decimal("0.00")
    reason_category: str
    reason_detail: str | None = None
    disposed_by: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
