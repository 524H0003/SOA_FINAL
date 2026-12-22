"""VoucherHoldCreateRequest schema for UC-035 atomic voucher hold creation."""

from decimal import Decimal

from pydantic import BaseModel, Field


class VoucherHoldCreateRequest(BaseModel):
    """Request sent by Order Service or checkout to hold one voucher usage."""

    voucher_code: str = Field(..., min_length=2, max_length=50)
    order_id: str = Field(..., min_length=1, max_length=36)
    quote_version: int = Field(default=1, ge=1)
    branch_id: str | None = None
    order_subtotal: Decimal = Field(..., ge=Decimal("0"))
    user_id: str | None = None
