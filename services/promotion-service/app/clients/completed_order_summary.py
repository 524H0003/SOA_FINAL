"""CompletedOrderSummary DTO returned by OrderClient for UC-041 Reporting Facade."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.clients.completed_order_item_summary import CompletedOrderItemSummary


class CompletedOrderSummary(BaseModel):
    """Minimal completed order snapshot consumed by UC-041 Revenue & Cost Matrix."""

    id: str
    branch_id: str
    status: str
    subtotal_amount: Decimal = Decimal("0.00")
    discount_amount: Decimal = Decimal("0.00")
    tax_amount: Decimal = Decimal("0.00")
    total_amount: Decimal = Decimal("0.00")
    items: list[CompletedOrderItemSummary] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(extra="ignore")
