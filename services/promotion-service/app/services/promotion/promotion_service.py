"""Promotion service layer - main service for applying promotions and reporting."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import Row, func
from sqlalchemy.orm import Session

from app.models.campaign import Campaign
from app.models.voucher import Voucher
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.schemas.promotion.apply_promo_request import ApplyPromoRequest
from app.schemas.promotion.apply_promo_response import ApplyPromoResponse
from app.schemas.promotion.promotion_usage_report_request import PromotionUsageReportRequest
from app.schemas.promotion.promotion_usage_report_response import PromotionUsageReportResponse
from app.schemas.voucher_hold.voucher_hold_consume_request import VoucherHoldConsumeRequest
from app.schemas.voucher_hold.voucher_hold_create_request import VoucherHoldCreateRequest
from app.schemas.voucher_hold.voucher_hold_release_request import VoucherHoldReleaseRequest
from app.services.voucher.voucher_service import VoucherService
from app.services.voucher_hold.voucher_hold_service import VoucherHoldService


class PromotionService:
    """Main promotion service for applying promos and generating reports."""

    def __init__(self, db: Session) -> None:
        """Initialize service with database session."""
        self.db = db
        self.voucher_service = VoucherService(db)
        self.hold_service = VoucherHoldService(db)

    def apply_promo(self, request: ApplyPromoRequest) -> ApplyPromoResponse:
        """Apply a promotion code to an order."""
        # Check voucher eligibility
        eligible, message, voucher = self.voucher_service.check_voucher_eligibility(
            request.code, request.order_amount
        )

        if not eligible or not voucher:
            return ApplyPromoResponse(
                success=False,
                discount_amount=Decimal("0"),
                message=message or "Voucher not eligible",
            )

        # Calculate discount
        discount_amount = self.voucher_service.calculate_discount(voucher, request.order_amount)

        # Create hold for the voucher
        expires_at = datetime.now(UTC) + timedelta(minutes=30)  # 30 min hold

        hold_request = VoucherHoldCreateRequest(
            voucher_id=voucher.id,
            order_id="",  # Will be set by order service
            checkout_id=request.checkout_id,
            quote_version=request.quote_version,
            expires_at=expires_at,
        )

        hold = self.hold_service.create_hold(hold_request)

        return ApplyPromoResponse(
            success=True,
            discount_amount=discount_amount,
            voucher_id=voucher.id,
            hold_id=hold.id,
            message="Promotion applied successfully",
        )

    def confirm_voucher_hold(self, hold_id: str, checkout_id: str) -> bool:
        """Confirm a voucher hold before payment."""
        hold = self.hold_service.confirm_hold(hold_id, checkout_id)
        return hold is not None

    def consume_voucher_hold(self, hold_id: str, checkout_id: str) -> bool:
        """Consume a voucher hold after successful payment."""
        hold = self.hold_service.consume_hold(
            VoucherHoldConsumeRequest(hold_id=hold_id, checkout_id=checkout_id)
        )
        if hold:
            # Increment voucher usage count
            self.voucher_service.increment_usage(hold.voucher_id)
            # Increment campaign usage count
            voucher = self.db.query(Voucher).filter(Voucher.id == hold.voucher_id).first()
            if voucher:
                campaign = (
                    self.db.query(Campaign).filter(Campaign.id == voucher.campaign_id).first()
                )
                if campaign:
                    campaign.used_count += 1
                    self.db.commit()
        return hold is not None

    def release_voucher_hold(
        self, hold_id: str, checkout_id: str, reason: str | None = None
    ) -> bool:
        """Release a voucher hold after failed payment or cancellation."""
        hold = self.hold_service.release_hold(
            VoucherHoldReleaseRequest(hold_id=hold_id, checkout_id=checkout_id, reason=reason)
        )
        return hold is not None

    def _build_hold_stats_query(
        self, request: PromotionUsageReportRequest
    ) -> list[Row[str, VoucherHoldStatus, int]]:
        """Build base query for hold statistics."""
        query = self.db.query(
            VoucherHold.voucher_id,
            VoucherHold.status,
            func.count(VoucherHold.id).label("count"),
        ).group_by(VoucherHold.voucher_id, VoucherHold.status)

        if request.voucher_id:
            query = query.filter(VoucherHold.voucher_id == request.voucher_id)

        if request.date_from:
            query = query.filter(VoucherHold.created_at >= request.date_from)

        if request.date_to:
            query = query.filter(VoucherHold.created_at <= request.date_to)

        return query.all()

    def _group_hold_stats(
        self, hold_stats: list[Row[str, VoucherHoldStatus, int]]
    ) -> dict[str, dict[str, int]]:
        """Group hold statistics by voucher."""
        voucher_stats: dict[str, dict[str, int]] = {}
        for voucher_id, status, count in hold_stats:
            if voucher_id not in voucher_stats:
                voucher_stats[voucher_id] = {
                    "reserved": 0,
                    "consumed": 0,
                    "released": 0,
                }
            if status in (VoucherHoldStatus.ACTIVE, VoucherHoldStatus.PAYMENT_PENDING):
                voucher_stats[voucher_id]["reserved"] += count
            elif status == VoucherHoldStatus.CONSUMED:
                voucher_stats[voucher_id]["consumed"] += count
            elif status in (VoucherHoldStatus.RELEASED, VoucherHoldStatus.EXPIRED):
                voucher_stats[voucher_id]["released"] += count
        return voucher_stats

    def _calculate_voucher_discount(self, voucher: Voucher) -> Decimal:
        """Calculate total discount for consumed holds of a voucher."""
        consumed_holds = (
            self.db.query(VoucherHold)
            .filter(
                VoucherHold.voucher_id == voucher.id,
                VoucherHold.status == VoucherHoldStatus.CONSUMED,
            )
            .all()
        )

        total_discount = Decimal("0")
        for _hold in consumed_holds:
            if voucher.discount_type != "percentage":
                total_discount += voucher.discount_value
        return total_discount

    def _build_voucher_report(
        self, voucher: Voucher, stats: dict[str, int], total_discount: Decimal
    ) -> PromotionUsageReportResponse:
        """Build report response for a single voucher."""
        campaign = self.db.query(Campaign).filter(Campaign.id == voucher.campaign_id).first()
        return PromotionUsageReportResponse(
            campaign_id=campaign.id if campaign else None,
            campaign_name=campaign.name if campaign else None,
            voucher_id=voucher.id,
            voucher_code=voucher.code,
            total_reserved=stats["reserved"],
            total_consumed=stats["consumed"],
            total_released=stats["released"],
            total_discount_amount=total_discount,
            data_as_of=datetime.now(UTC),
            notes="Data may have slight delay due to async processing",
        )

    def _build_campaign_report(
        self, campaign: Campaign, voucher_stats: dict[str, dict[str, int]]
    ) -> PromotionUsageReportResponse:
        """Build campaign-level aggregate report."""
        vouchers = self.db.query(Voucher).filter(Voucher.campaign_id == campaign.id).all()
        total_reserved = 0
        total_consumed = 0
        total_released = 0

        for voucher in vouchers:
            v_stats = voucher_stats.get(voucher.id, {"reserved": 0, "consumed": 0, "released": 0})
            total_reserved += v_stats["reserved"]
            total_consumed += v_stats["consumed"]
            total_released += v_stats["released"]

        return PromotionUsageReportResponse(
            campaign_id=campaign.id,
            campaign_name=campaign.name,
            voucher_id=None,
            voucher_code=None,
            total_reserved=total_reserved,
            total_consumed=total_consumed,
            total_released=total_released,
            total_discount_amount=Decimal("0"),
            data_as_of=datetime.now(UTC),
            notes=("Campaign-level aggregate. Data may have slight delay due to async processing"),
        )

    def get_promotion_usage_report(
        self, request: PromotionUsageReportRequest
    ) -> list[PromotionUsageReportResponse]:
        """Generate promotion usage report."""
        results = []

        # Build and execute query
        hold_stats = self._build_hold_stats_query(request)

        # Group by voucher
        voucher_stats = self._group_hold_stats(hold_stats)

        # Build response for each voucher
        for voucher_id, stats in voucher_stats.items():
            voucher = self.db.query(Voucher).filter(Voucher.id == voucher_id).first()
            if not voucher:
                continue

            total_discount = self._calculate_voucher_discount(voucher)
            results.append(self._build_voucher_report(voucher, stats, total_discount))

        # If campaign_id filter is provided, also include campaign-level stats
        if request.campaign_id and not request.voucher_id:
            campaign = self.db.query(Campaign).filter(Campaign.id == request.campaign_id).first()
            if campaign:
                results.insert(0, self._build_campaign_report(campaign, voucher_stats))

        return results

    def expire_holds(self) -> int:
        """Expire old holds."""
        return self.hold_service.expire_holds()
