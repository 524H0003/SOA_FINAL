"""VoucherHoldResponse schema matching Order Service VoucherHoldSummary contract."""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.voucher_hold_status import VoucherHoldStatus


class VoucherHoldResponse(BaseModel):
    """Serialized voucher hold state returned by /api/v1/voucher-holds endpoints."""

    id: str
    hold_id: str
    campaign_id: str
    voucher_code: str
    order_id: str
    quote_version: int
    hold_type: str
    status: VoucherHoldStatus
    discount_amount: Decimal
    expires_at: datetime
    consumed_at: datetime | None = None
    released_at: datetime | None = None
    created_at: datetime
