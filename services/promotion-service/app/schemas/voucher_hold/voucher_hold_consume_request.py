"""VoucherHoldConsumeRequest schema for UC-036 hold consumption."""

from pydantic import BaseModel


class VoucherHoldConsumeRequest(BaseModel):
    """Optional audit metadata when consuming a voucher hold."""

    order_id: str | None = None
    customer_id: str | None = None
