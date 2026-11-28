"""VoucherHoldReleaseRequest schema for UC-036 hold release."""

from pydantic import BaseModel


class VoucherHoldReleaseRequest(BaseModel):
    """Optional order/reason metadata when releasing an unconsumed voucher hold."""

    order_id: str | None = None
    reason: str | None = None
