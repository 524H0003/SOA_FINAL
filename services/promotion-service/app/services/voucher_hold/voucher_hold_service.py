"""VoucherHoldService implementing UC-034 promo evaluation and UC-035 atomic holds."""

from datetime import UTC, datetime, timedelta
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.campaign import Campaign
from app.models.event_outbox import EventOutbox
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.models.voucher_usage import VoucherUsage
from app.schemas.promotion.apply_promo_request import ApplyPromoRequest
from app.schemas.promotion.apply_promo_response import ApplyPromoResponse
from app.schemas.voucher_hold.voucher_hold_create_request import VoucherHoldCreateRequest
from app.schemas.voucher_hold.voucher_hold_response import VoucherHoldResponse
from app.services.voucher_hold.discount_calculator import DiscountCalculator
from app.services.voucher_hold.voucher_eligibility import (
    ACTIVE_HOLD_STATES,
    VoucherEligibilityChecker,
)


class VoucherHoldService:
    """Handles eligibility checks, atomic quota holds, protection, consumption, and release."""

    def __init__(self, db: Session) -> None:
        """Initialize VoucherHoldService with a SQLAlchemy session."""
        self.db = db
        self.eligibility = VoucherEligibilityChecker(db)

    def _serialize(self, hold: VoucherHold, voucher_code: str | None = None) -> VoucherHoldResponse:
        """Convert VoucherHold ORM model to VoucherHoldResponse matching OrderClient."""
        code = voucher_code
        if code is None:
            campaign = self.db.query(Campaign).filter(Campaign.id == hold.campaign_id).first()
            code = campaign.code if campaign is not None else ""
        return VoucherHoldResponse(
            id=hold.id,
            hold_id=hold.id,
            campaign_id=hold.campaign_id,
            voucher_code=code,
            order_id=hold.order_id,
            quote_version=hold.quote_version,
            hold_type=hold.hold_type,
            status=hold.status,
            discount_amount=hold.discount_amount,
            expires_at=hold.expires_at,
            consumed_at=hold.consumed_at,
            released_at=hold.released_at,
            created_at=hold.created_at,
        )

    def create_hold(
        self,
        data: VoucherHoldCreateRequest,
        *,
        idempotency_key: str | None = None,
    ) -> tuple[VoucherHoldResponse, bool]:
        """Atomically lock campaign row and reserve 1 voucher hold (UC-035)."""
        if idempotency_key:
            existing = (
                self.db.query(VoucherHold)
                .filter(
                    VoucherHold.idempotency_key == idempotency_key,
                    VoucherHold.is_deleted.is_(False),
                    VoucherHold.status != VoucherHoldStatus.CONSUMED,
                )
                .first()
            )
            if existing is not None:
                return self._serialize(existing), False

            # Delete any CONSUMED hold with the same idempotency_key to avoid unique constraint violation
            consumed_hold = (
                self.db.query(VoucherHold)
                .filter(
                    VoucherHold.idempotency_key == idempotency_key,
                    VoucherHold.is_deleted.is_(False),
                    VoucherHold.status == VoucherHoldStatus.CONSUMED,
                )
                .first()
            )
            if consumed_hold is not None:
                self.db.delete(consumed_hold)
                self.db.flush()

        normalized = data.voucher_code.strip().upper()
        campaign = (
            self.db.query(Campaign)
            .filter(Campaign.code == normalized, Campaign.is_deleted.is_(False))
            .with_for_update()
            .first()
        )
        err_status, err_code, err_msg = self.eligibility.check(
            campaign,
            branch_id=data.branch_id,
            order_subtotal=data.order_subtotal,
        )
        if err_status is not None or campaign is None:
            raise HTTPException(
                status_code=err_status or status.HTTP_400_BAD_REQUEST,
                detail={"code": err_code or "VOUCHER_INVALID", "message": err_msg or "Invalid"},
            )

        existing_pair = (
            self.db.query(VoucherHold)
            .filter(
                VoucherHold.campaign_id == campaign.id,
                VoucherHold.order_id == data.order_id,
                VoucherHold.quote_version == data.quote_version,
                VoucherHold.status.in_(ACTIVE_HOLD_STATES),
                VoucherHold.is_deleted.is_(False),
            )
            .first()
        )
        if existing_pair is not None:
            return self._serialize(existing_pair, campaign.code), False

        discount = DiscountCalculator.calculate_discount(campaign, data.order_subtotal)
        hold = VoucherHold(
            campaign_id=campaign.id,
            order_id=data.order_id,
            quote_version=data.quote_version,
            hold_type="VOUCHER",
            status=VoucherHoldStatus.AVAILABLE,
            discount_amount=discount,
            customer_id=data.user_id,
            idempotency_key=idempotency_key,
            is_deleted=False,
            expires_at=datetime.now(UTC) + timedelta(minutes=settings.VOUCHER_HOLD_TTL_MINUTES),
        )
        self.db.add(hold)
        self.db.flush()  # Get hold.id before creating EventOutbox
        self.db.add(
            EventOutbox(
                aggregate_type="VoucherHold",
                aggregate_id=hold.id,
                event_type="VoucherReserved",
                producer="promotion-service",
                payload={
                    "hold_id": hold.id,
                    "campaign_id": hold.campaign_id,
                    "order_id": hold.order_id,
                    "quote_version": hold.quote_version,
                    "discount_amount": str(hold.discount_amount),
                },
            )
        )
        self.db.commit()
        self.db.refresh(hold)
        return self._serialize(hold, campaign.code), True

    def apply_promo(
        self,
        data: ApplyPromoRequest,
        *,
        idempotency_key: str | None = None,
    ) -> ApplyPromoResponse:
        """Evaluate promo eligibility & discount, optionally reserving a hold (UC-034)."""
        normalized = data.voucher_code.strip().upper()
        campaign = (
            self.db.query(Campaign)
            .filter(Campaign.code == normalized, Campaign.is_deleted.is_(False))
            .first()
        )
        err_status, err_code, err_msg = self.eligibility.check(
            campaign,
            branch_id=data.branch_id,
            order_subtotal=data.order_subtotal,
        )
        if err_status is not None or campaign is None:
            if err_status == status.HTTP_409_CONFLICT:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={"code": err_code, "message": err_msg},
                )
            return ApplyPromoResponse(
                eligible=False,
                voucher_code=normalized,
                campaign_id=campaign.id if campaign is not None else None,
                discount_amount=Decimal("0.00"),
                final_amount=DiscountCalculator.quantize(data.order_subtotal),
                hold_id=None,
                reason=err_msg,
            )

        discount = DiscountCalculator.calculate_discount(campaign, data.order_subtotal)
        hold_id: str | None = None
        if data.reserve and data.order_id:
            hold_resp, _ = self.create_hold(
                VoucherHoldCreateRequest(
                    voucher_code=normalized,
                    order_id=data.order_id,
                    quote_version=data.quote_version,
                    branch_id=data.branch_id,
                    order_subtotal=data.order_subtotal,
                    user_id=data.user_id,
                ),
                idempotency_key=idempotency_key,
            )
            hold_id = hold_resp.hold_id

        final_amount = DiscountCalculator.quantize(
            max(Decimal("0.00"), data.order_subtotal - discount)
        )
        return ApplyPromoResponse(
            eligible=True,
            voucher_code=campaign.code,
            campaign_id=campaign.id,
            discount_amount=discount,
            final_amount=final_amount,
            hold_id=hold_id,
            reason=None,
        )

    def _get_hold_or_404(self, hold_id: str) -> VoucherHold:
        """Load a non-deleted VoucherHold or raise 404."""
        hold = (
            self.db.query(VoucherHold)
            .filter(VoucherHold.id == hold_id, VoucherHold.is_deleted.is_(False))
            .first()
        )
        if hold is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "VOUCHER_HOLD_NOT_FOUND", "message": "Voucher hold not found"},
            )
        return hold

    def list_holds(
        self,
        *,
        order_id: str | None = None,
        campaign_id: str | None = None,
    ) -> list[VoucherHoldResponse]:
        """List non-deleted voucher holds filtered by order or campaign."""
        query = self.db.query(VoucherHold).filter(VoucherHold.is_deleted.is_(False))
        if order_id:
            query = query.filter(VoucherHold.order_id == order_id)
        if campaign_id:
            query = query.filter(VoucherHold.campaign_id == campaign_id)
        return [self._serialize(h) for h in query.order_by(VoucherHold.created_at.desc()).all()]

    def get_hold(self, hold_id: str) -> VoucherHoldResponse:
        """Retrieve a single voucher hold by ID."""
        return self._serialize(self._get_hold_or_404(hold_id))

    def protect_hold(self, hold_id: str) -> VoucherHoldResponse:
        """Transition HELD -> PAYMENT_PENDING so hold cannot auto-expire during payment."""
        hold = self._get_hold_or_404(hold_id)
        if hold.status == VoucherHoldStatus.PAYMENT_PENDING:
            return self._serialize(hold)
        if hold.status != VoucherHoldStatus.AVAILABLE:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INVALID_HOLD_TRANSITION",
                    "message": f"Cannot protect voucher hold in status {hold.status}",
                },
            )
        hold.status = VoucherHoldStatus.PAYMENT_PENDING
        self.db.commit()
        self.db.refresh(hold)
        return self._serialize(hold)

    def consume_hold(
        self,
        hold_id: str,
        *,
        customer_id: str | None = None,
    ) -> VoucherHoldResponse:
        """Consume a voucher hold once and record VoucherUsage + VoucherConsumed outbox."""
        hold = self._get_hold_or_404(hold_id)
        if hold.status == VoucherHoldStatus.CONSUMED:
            return self._serialize(hold)
        if hold.status not in ACTIVE_HOLD_STATES:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INVALID_HOLD_TRANSITION",
                    "message": f"Cannot consume voucher hold in status {hold.status}",
                },
            )
        now = datetime.now(UTC)
        hold.status = VoucherHoldStatus.CONSUMED
        hold.consumed_at = now
        self.db.add(
            VoucherUsage(
                campaign_id=hold.campaign_id,
                customer_id=customer_id or hold.customer_id,
                order_id=hold.order_id,
                discount_applied=hold.discount_amount,
                is_deleted=False,
                used_at=now,
            )
        )
        self.db.add(
            EventOutbox(
                aggregate_type="VoucherHold",
                aggregate_id=hold.id,
                event_type="VoucherConsumed",
                producer="promotion-service",
                payload={
                    "hold_id": hold.id,
                    "campaign_id": hold.campaign_id,
                    "order_id": hold.order_id,
                    "discount_applied": str(hold.discount_amount),
                },
            )
        )
        self.db.commit()
        self.db.refresh(hold)
        return self._serialize(hold)

    def release_hold(self, hold_id: str, *, reason: str | None = None) -> VoucherHoldResponse:
        """Release an unconsumed voucher hold and record VoucherHoldReleased outbox."""
        hold = self._get_hold_or_404(hold_id)
        if hold.status == VoucherHoldStatus.RELEASED:
            return self._serialize(hold)
        if hold.status == VoucherHoldStatus.CONSUMED:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "HOLD_ALREADY_CONSUMED",
                    "message": "Consumed voucher holds cannot be released",
                },
            )
        hold.status = VoucherHoldStatus.RELEASED
        hold.released_at = datetime.now(UTC)
        self.db.add(
            EventOutbox(
                aggregate_type="VoucherHold",
                aggregate_id=hold.id,
                event_type="VoucherHoldReleased",
                producer="promotion-service",
                payload={
                    "hold_id": hold.id,
                    "campaign_id": hold.campaign_id,
                    "order_id": hold.order_id,
                    "reason": reason or "released",
                },
            )
        )
        self.db.commit()
        self.db.refresh(hold)
        return self._serialize(hold)
