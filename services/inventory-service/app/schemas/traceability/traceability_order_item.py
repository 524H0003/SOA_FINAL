"""Order traceability item schema."""

from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.traceability.receipt_chain_item import ReceiptChainItem


class TraceabilityOrderItem(BaseModel):
    """Single traceability item for an order."""

    entity_type: str | None = None
    entity_id: str | None = None
    order_id: str
    trace_type: str  # HOLD_CONSUME or STOCK_ISSUE
    ingredient_id: str
    ingredient_name: str | None = None
    warehouse_id: str
    warehouse_name: str | None = None
    quantity: float
    ledger_id: str
    ledger_created_at: datetime | None = None
    receipt_chain: list[ReceiptChainItem] = Field(default_factory=list)
