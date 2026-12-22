"""HoldResponse schema for UC-026 and UC-027 hold group operations."""

from datetime import datetime

from pydantic import BaseModel

from app.models.hold_status import HoldStatus
from app.schemas.hold.hold_line_response import HoldLineResponse


class HoldResponse(BaseModel):
    """Grouped atomic checkout reservation returned to Order/Payment services."""

    hold_id: str
    warehouse_id: str
    order_id: str
    quote_version: int
    status: HoldStatus
    expires_at: datetime
    consumed_at: datetime | None = None
    released_at: datetime | None = None
    lines: list[HoldLineResponse]
