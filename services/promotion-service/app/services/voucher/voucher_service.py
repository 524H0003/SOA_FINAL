"""Voucher service layer."""

from datetime import UTC, datetime
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.campaign import Campaign
from app.models.campaign_status import CampaignStatus
from app.models.voucher import Voucher
from app.models.voucher_status import VoucherStatus
from app.schemas.voucher.voucher_create_request import VoucherCreateRequest
from app.schemas.voucher.voucher_update_request import VoucherUpdateRequest


class VoucherService:
    """Service for voucher operations."""

    def __init__(self, db: Session) -> None:
        """Initialize service with database session."""
        self.db = db

    def create_voucher(self, request: VoucherCreateRequest) -> Voucher:
        """Create a new voucher."""
        # Verify campaign exists
        campaign = self.db.query(Campaign).filter(Campaign.id == request.campaign_id).first()
        if not campaign:
            raise ValueError("Campaign not found")

        voucher = Voucher(
            campaign_id=request.campaign_id,
            code=request.code,
            name=request.name,
            description=request.description,
            discount_type=request.discount_type,
            discount_value=request.discount_value,
            min_order_amount=request.min_order_amount,
            max_discount_amount=request.max_discount_amount,
            usage_limit=request.usage_limit,
            status=VoucherStatus.ACTIVE,
            valid_from=request.valid_from,
            valid_until=request.valid_until,
        )
        self.db.add(voucher)
        self.db.commit()
        self.db.refresh(voucher)
        return voucher

    def get_voucher(self, voucher_id: str) -> Voucher | None:
        """Get voucher by ID."""
        return self.db.query(Voucher).filter(Voucher.id == voucher_id).first()

    def get_voucher_by_code(self, code: str) -> Voucher | None:
        """Get voucher by code."""
        return self.db.query(Voucher).filter(Voucher.code == code).first()

    def list_vouchers(
        self,
        campaign_id: str | None = None,
        skip: int = 0,
        limit: int = 100,
        status: VoucherStatus | None = None,
    ) -> list[Voucher]:
        """List vouchers with optional filters."""
        query = self.db.query(Voucher)
        if campaign_id:
            query = query.filter(Voucher.campaign_id == campaign_id)
        if status:
            query = query.filter(Voucher.status == status)
        return query.offset(skip).limit(limit).all()

    def list_active_vouchers(
        self, campaign_id: str | None = None, skip: int = 0, limit: int = 100
    ) -> list[Voucher]:
        """List active and valid vouchers."""
        now = datetime.now(UTC)
        query = self.db.query(Voucher).filter(
            Voucher.status == VoucherStatus.ACTIVE,
            Voucher.valid_from <= now,
            Voucher.valid_until >= now,
        )
        if campaign_id:
            query = query.filter(Voucher.campaign_id == campaign_id)
        return query.offset(skip).limit(limit).all()

    def update_voucher(self, voucher_id: str, request: VoucherUpdateRequest) -> Voucher | None:
        """Update voucher fields."""
        voucher = self.get_voucher(voucher_id)
        if voucher:
            update_data = request.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                if hasattr(voucher, key):
                    setattr(voucher, key, value)
            self.db.commit()
            self.db.refresh(voucher)
        return voucher

    def _get_aware_datetime(self, dt: datetime) -> datetime:
        """Ensure datetime is timezone-aware (UTC)."""
        if dt.tzinfo is None:
            return dt.replace(tzinfo=UTC)
        return dt

    def _check_voucher_status(self, voucher: Voucher, now: datetime) -> str | None:
        """Check voucher status and validity. Returns error message or None."""
        if voucher.status != VoucherStatus.ACTIVE:
            return f"Voucher is {voucher.status.value}"

        valid_from = self._get_aware_datetime(voucher.valid_from)
        valid_until = self._get_aware_datetime(voucher.valid_until)

        if valid_from > now:
            return "Voucher not yet valid"
        if valid_until < now:
            return "Voucher has expired"
        if voucher.usage_limit and voucher.used_count >= voucher.usage_limit:
            return "Voucher usage limit reached"
        return None

    def _check_campaign_status(self, campaign: Campaign, now: datetime) -> str | None:
        """Check campaign status and validity. Returns error message or None."""
        if campaign.status != CampaignStatus.ACTIVE:
            return f"Campaign is {campaign.status.value}"

        campaign_valid_from = self._get_aware_datetime(campaign.valid_from)
        if campaign_valid_from > now:
            return "Campaign not yet valid"

        campaign_valid_until = self._get_aware_datetime(campaign.valid_until)
        if campaign_valid_until < now:
            return "Campaign has expired"

        if campaign.usage_limit and campaign.used_count >= campaign.usage_limit:
            return "Campaign usage limit reached"
        return None

    def check_voucher_eligibility(
        self, code: str, order_amount: Decimal
    ) -> tuple[bool, str | None, Voucher | None]:
        """Check if a voucher code is eligible for the given order amount."""
        voucher = self.get_voucher_by_code(code)
        if not voucher:
            return False, "Voucher not found", None

        now = datetime.now(UTC)

        # Check voucher status
        error = self._check_voucher_status(voucher, now)
        if error:
            return False, error, None

        # Check minimum order amount
        if voucher.min_order_amount and order_amount < voucher.min_order_amount:
            return False, f"Minimum order amount is {voucher.min_order_amount}", None

        # Check campaign status
        campaign = self.db.query(Campaign).filter(Campaign.id == voucher.campaign_id).first()
        if campaign:
            error = self._check_campaign_status(campaign, now)
            if error:
                return False, error, None

        return True, None, voucher

    def calculate_discount(self, voucher: Voucher, order_amount: Decimal) -> Decimal:
        """Calculate discount amount for a voucher."""
        if voucher.discount_type == "percentage":
            discount = order_amount * voucher.discount_value / Decimal("100")
        else:  # fixed_amount
            discount = voucher.discount_value

        # Apply max discount limit
        if voucher.max_discount_amount and discount > voucher.max_discount_amount:
            discount = voucher.max_discount_amount

        return discount

    def increment_usage(self, voucher_id: str) -> Voucher | None:
        """Increment voucher usage count."""
        voucher = self.get_voucher(voucher_id)
        if voucher:
            voucher.used_count += 1
            # Check if exhausted
            if voucher.usage_limit and voucher.used_count >= voucher.usage_limit:
                voucher.status = VoucherStatus.EXHAUSTED
            self.db.commit()
            self.db.refresh(voucher)
        return voucher

    def delete_voucher(self, voucher_id: str) -> bool:
        """Delete voucher."""
        voucher = self.get_voucher(voucher_id)
        if voucher:
            self.db.delete(voucher)
            self.db.commit()
            return True
        return False
