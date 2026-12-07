"""Typed dictionary for an order traceability item."""

from typing import TypedDict

from app.schemas.traceability.receipt_chain_item_dict import ReceiptChainItemDict


class TraceabilityOrderItemDict(TypedDict):
    """Order traceability item returned by traceability queries."""

    entity_type: str
    entity_id: str
    order_id: str
    trace_type: str
    ingredient_id: str
    ingredient_name: str | None
    warehouse_id: str
    warehouse_name: str | None
    quantity: float
    ledger_id: str
    ledger_created_at: str | None
    receipt_chain: list[ReceiptChainItemDict]
