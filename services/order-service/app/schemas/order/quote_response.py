"""QuoteResponse schema for UC-014, UC-015, and UC-017."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.models.quote_status import QuoteStatus


class QuoteResponse(BaseModel):
    """Serialized versioned checkout quote snapshot."""

    id: str
    order_id: str
    version: int
    subtotal: Decimal
    discount_amount: Decimal
    tax_amount: Decimal
    total_amount: Decimal
    hold_references: dict[str, object]
    expires_at: datetime
    status: QuoteStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
