"""OrderSnapshot DTO returned by OrderClient for UC-028 and UC-044."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.clients.order_quote_snapshot import OrderQuoteSnapshot


class OrderSnapshot(BaseModel):
    """Minimal Order Service snapshot needed to verify payable quote and holds."""

    id: str
    user_id: str | None = None
    session_id: str | None = None
    branch_id: str
    status: str
    total_amount: Decimal = Decimal("0.00")
    quote_version: int = 0
    active_quote: OrderQuoteSnapshot | None = None

    model_config = ConfigDict(extra="ignore")
