"""Typed dictionary for a lot traceability response."""

from typing import TypedDict

from app.schemas.traceability.traceability_lot_item_dict import TraceabilityLotItemDict


class TraceabilityLotResponseDict(TypedDict):
    """Lot traceability response payload."""

    lot_no: str
    trace_chain: list[TraceabilityLotItemDict]
