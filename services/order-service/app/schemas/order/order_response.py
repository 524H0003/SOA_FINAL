"""OrderResponse schema for UC-013..UC-018 order views and tracking."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.order_priority import OrderPriority
from app.models.order_status import OrderStatus
from app.schemas.order.quote_response import QuoteResponse
from app.schemas.order_item.order_item_response import OrderItemResponse


class OrderResponse(BaseModel):
    """Full dining order round view including line items, quote snapshot, and sync flags."""

    id: str
    user_id: str | None = None
    session_id: str | None = None
    branch_id: str
    table_id: str | None = None
    round_number: int
    status: OrderStatus
    priority: OrderPriority
    subtotal_amount: Decimal
    discount_amount: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    quote_version: int
    payment_succeeded: bool
    stock_consumed: bool
    compensation_pending: bool = False
    items: list[OrderItemResponse] = Field(default_factory=list)
    active_quote: QuoteResponse | None = None
    created_at: datetime
    updated_at: datetime
