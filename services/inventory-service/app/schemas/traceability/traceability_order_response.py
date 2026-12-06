"""Response schema for order-based traceability."""

from pydantic import BaseModel, Field

from app.schemas.traceability.traceability_order_item import TraceabilityOrderItem


class TraceabilityOrderResponse(BaseModel):
    """Response for order traceability endpoint."""

    order_id: str
    trace_chain: list[TraceabilityOrderItem] = Field(default_factory=list)
