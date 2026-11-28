"""StockLedgerResponse schema exposing immutable stock audit records."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.stock_ledger_type import StockLedgerType


class StockLedgerResponse(BaseModel):
    """Serialized stock_ledger audit entry."""

    id: str
    stock_id: str
    warehouse_id: str
    ingredient_id: str
    change_type: StockLedgerType
    quantity_change: Decimal
    balance_before: Decimal
    balance_after: Decimal
    reference_type: str
    reference_id: str
    actor_id: str | None = None
    reason: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
