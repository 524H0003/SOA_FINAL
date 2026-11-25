"""Voucher hold service layer."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models.voucher import Voucher
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.schemas.voucher_hold.voucher_hold_consume_request import VoucherHoldConsumeRequest
from app.schemas.voucher_hold.voucher_hold_create_request import VoucherHoldCreateRequest
from app.schemas.voucher_hold.voucher_hold_release_request import VoucherHoldReleaseRequest


class VoucherHoldService:
    """Service for voucher hold operations."""

    def __init__(self, db: Session) -> None:
        """Initialize service with database session."""
        self.db = db

    def create_hold(self, request: VoucherHoldCreateRequest) -> VoucherHold:
        """Create a new voucher hold."""
        # Verify voucher exists
        voucher = self.db.query(Voucher).filter(Voucher.id == request.voucher_id).first()
        if not voucher:
            raise ValueError("Voucher not found")

        # Check for existing hold with same checkout_id (idempotency)
        existing_hold = (
            self.db.query(VoucherHold)
            .filter(
                VoucherHold.checkout_id == request.checkout_id,
                VoucherHold.voucher_id == request.voucher_id,
            )
            .first()
        )
        if existing_hold:
            return existing_hold

        hold = VoucherHold(
            voucher_id=request.voucher_id,
            order_id=request.order_id,
            checkout_id=request.checkout_id,
            quote_version=request.quote_version,
            status=VoucherHoldStatus.ACTIVE,
            expires_at=request.expires_at,
        )
        self.db.add(hold)
        self.db.commit()
        self.db.refresh(hold)
        return hold

    def get_hold(self, hold_id: str) -> VoucherHold | None:
        """Get voucher hold by ID."""
        return self.db.query(VoucherHold).filter(VoucherHold.id == hold_id).first()

    def get_hold_by_checkout(self, checkout_id: str) -> VoucherHold | None:
        """Get voucher hold by checkout ID."""
        return self.db.query(VoucherHold).filter(VoucherHold.checkout_id == checkout_id).first()

    def list_holds(
        self,
        voucher_id: str | None = None,
        order_id: str | None = None,
        status: VoucherHoldStatus | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[VoucherHold]:
        """List voucher holds with optional filters."""
        query = self.db.query(VoucherHold)
        if voucher_id:
            query = query.filter(VoucherHold.voucher_id == voucher_id)
        if order_id:
            query = query.filter(VoucherHold.order_id == order_id)
        if status:
            query = query.filter(VoucherHold.status == status)
        return query.offset(skip).limit(limit).all()

    def confirm_hold(self, hold_id: str, checkout_id: str) -> VoucherHold | None:
        """Confirm a voucher hold (transition to PAYMENT_PENDING)."""
        hold = self.get_hold(hold_id)
        if hold and hold.checkout_id == checkout_id:
            if hold.status == VoucherHoldStatus.ACTIVE:
                hold.status = VoucherHoldStatus.PAYMENT_PENDING
                hold.confirmed_at = datetime.now(UTC)
                self.db.commit()
                self.db.refresh(hold)
        return hold

    def consume_hold(self, request: VoucherHoldConsumeRequest) -> VoucherHold | None:
        """Consume a voucher hold (mark as used)."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.checkout_id == request.checkout_id:
            if hold.status in [VoucherHoldStatus.ACTIVE, VoucherHoldStatus.PAYMENT_PENDING]:
                hold.status = VoucherHoldStatus.CONSUMED
                hold.consumed_at = datetime.now(UTC)
                self.db.commit()
                self.db.refresh(hold)
        return hold

    def release_hold(self, request: VoucherHoldReleaseRequest) -> VoucherHold | None:
        """Release a voucher hold."""
        hold = self.get_hold(request.hold_id)
        if hold and hold.checkout_id == request.checkout_id:
            if hold.status in [VoucherHoldStatus.ACTIVE, VoucherHoldStatus.PAYMENT_PENDING]:
                hold.status = VoucherHoldStatus.RELEASED
                hold.released_at = datetime.now(UTC)
                if request.reason:
                    hold.notes = request.reason
                self.db.commit()
                self.db.refresh(hold)
        return hold

    def expire_holds(self) -> int:
        """Expire holds that have passed their expiration time."""
        now = datetime.now(UTC)
        expired_holds = (
            self.db.query(VoucherHold)
            .filter(
                VoucherHold.status.in_(
                    [VoucherHoldStatus.ACTIVE, VoucherHoldStatus.PAYMENT_PENDING]
                ),
                VoucherHold.expires_at < now,
            )
            .all()
        )
        count = 0
        for hold in expired_holds:
            hold.status = VoucherHoldStatus.EXPIRED
            count += 1
        if count > 0:
            self.db.commit()
        return count
