"""DiscountCalculator and timezone helpers for Promotion & Reporting calculations."""

from datetime import UTC, date, datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal

from app.models.campaign import Campaign
from app.models.discount_type import DiscountType

VN_TZ = timezone(timedelta(hours=7))


class DiscountCalculator:
    """Stateless VND discount math and Asia/Ho_Chi_Minh timezone helpers."""

    @staticmethod
    def ensure_utc(value: datetime) -> datetime:
        """Attach UTC timezone to naive SQLite datetimes or convert aware ones to UTC."""
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    @staticmethod
    def to_vn_date(value: datetime) -> date:
        """Convert a timestamp into a calendar date in Asia/Ho_Chi_Minh (UTC+7)."""
        return DiscountCalculator.ensure_utc(value).astimezone(VN_TZ).date()

    @staticmethod
    def quantize(amount: Decimal) -> Decimal:
        """Normalize monetary values to 2 decimal places."""
        return amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    @staticmethod
    def calculate_discount(campaign: Campaign, order_subtotal: Decimal) -> Decimal:
        """Compute campaign discount capped by max_discount and order_subtotal."""
        if order_subtotal <= Decimal("0.00"):
            return Decimal("0.00")
        if campaign.discount_type == DiscountType.PERCENT:
            raw = (order_subtotal * campaign.discount_value) / Decimal("100")
            if campaign.max_discount is not None and raw > campaign.max_discount:
                raw = campaign.max_discount
        else:
            raw = campaign.discount_value
        capped = min(raw, order_subtotal)
        if capped < Decimal("0.00"):
            return Decimal("0.00")
        return DiscountCalculator.quantize(capped)
