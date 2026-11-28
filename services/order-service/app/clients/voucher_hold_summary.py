"""VoucherHoldSummary DTO returned by PromotionClient for UC-014..017."""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class VoucherHoldSummary(BaseModel):
    """Minimal voucher reservation and discount payload from Promotion Service."""

    hold_id: str
    voucher_code: str
    discount_amount: Decimal = Decimal("0.00")
    status: str = "HELD"

    model_config = ConfigDict(extra="ignore")
