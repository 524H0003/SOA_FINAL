"""Typed dictionary for an order traceability response."""

from typing import TypedDict

from app.schemas.traceability.traceability_order_item_dict import (
    TraceabilityOrderItemDict,
)


class TraceabilityOrderResponseDict(TypedDict):
    """Order traceability response payload."""

    order_id: str
    trace_chain: list[TraceabilityOrderItemDict]
