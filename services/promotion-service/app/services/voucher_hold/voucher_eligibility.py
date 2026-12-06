"""VoucherEligibilityChecker validating active window, branch scope, and quota limits."""

from datetime import UTC, datetime
from decimal import Decimal

from fastapi import status
from sqlalchemy.orm import Session

from app.models.campaign import Campaign
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.models.voucher_usage import VoucherUsage
from app.services.voucher_hold.discount_calculator import DiscountCalculator

ACTIVE_HOLD_STATES = [
    VoucherHoldStatus.AVAILABLE,
    VoucherHoldStatus.HELD,
    VoucherHoldStatus.PAYMENT_PENDING,
    VoucherHoldStatus.RECONCILING,
]


class VoucherEligibilityChecker:
    """Checks campaign active state, schedule window, branch scope, min order, and quota."""

    def __init__(self, db: Session) -> None:
        """Initialize VoucherEligibilityChecker with a SQLAlchemy session."""
        self.db = db

    def count_committed(self, campaign_id: str) -> int:
        """Count active holds plus consumed usages for concurrency-safe quota checks."""
        held = (
            self.db.query(VoucherHold)
            .filter(
                VoucherHold.campaign_id == campaign_id,
                VoucherHold.is_deleted.is_(False),
                VoucherHold.status.in_(ACTIVE_HOLD_STATES),
            )
            .count()
        )
        used = (
            self.db.query(VoucherUsage)
            .filter(
                VoucherUsage.campaign_id == campaign_id,
                VoucherUsage.is_deleted.is_(False),
            )
            .count()
        )
        return held + used

    @staticmethod
    def _check_window_and_branch(
        campaign: Campaign,
        *,
        branch_id: str | None,
    ) -> tuple[int | None, str | None, str | None]:
        """Verify active flag, validity window, and branch match."""
        if not campaign.is_active:
            return status.HTTP_400_BAD_REQUEST, "VOUCHER_INACTIVE", "Voucher is no longer active"
        now = datetime.now(UTC)
        starts_at = DiscountCalculator.ensure_utc(campaign.starts_at)
        ends_at = DiscountCalculator.ensure_utc(campaign.ends_at)
        if now < starts_at or now > ends_at:
            return status.HTTP_400_BAD_REQUEST, "VOUCHER_EXPIRED", "Voucher outside validity window"
        if campaign.branch_id is not None and branch_id is not None:
            if campaign.branch_id != branch_id:
                return (
                    status.HTTP_400_BAD_REQUEST,
                    "VOUCHER_BRANCH_MISMATCH",
                    "Voucher not valid at this branch",
                )
        return None, None, None

    def check(
        self,
        campaign: Campaign | None,
        *,
        branch_id: str | None,
        order_subtotal: Decimal,
    ) -> tuple[int | None, str | None, str | None]:
        """Return (http_status, error_code, message) when ineligible, else (None, None, None)."""
        if campaign is None or campaign.is_deleted:
            return status.HTTP_404_NOT_FOUND, "VOUCHER_NOT_FOUND", "Voucher code not found"
        window_err = self._check_window_and_branch(campaign, branch_id=branch_id)
        if window_err[0] is not None:
            return window_err
        if order_subtotal < campaign.min_order_amount:
            return (
                status.HTTP_400_BAD_REQUEST,
                "MIN_ORDER_NOT_MET",
                f"Minimum order amount {campaign.min_order_amount} not met",
            )
        if campaign.usage_limit is not None:
            if self.count_committed(campaign.id) >= campaign.usage_limit:
                return (
                    status.HTTP_409_CONFLICT,
                    "VOUCHER_USAGE_LIMIT_REACHED",
                    "Voucher usage limit reached",
                )
        return None, None, None
