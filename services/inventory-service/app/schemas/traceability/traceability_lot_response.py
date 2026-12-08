"""Response schema for lot-based traceability."""

from pydantic import BaseModel, Field

from app.schemas.traceability.traceability_lot_item import TraceabilityLotItem


class TraceabilityLotResponse(BaseModel):
    """Response for lot traceability endpoint."""

    lot_no: str
    trace_chain: list[TraceabilityLotItem] = Field(default_factory=list)
