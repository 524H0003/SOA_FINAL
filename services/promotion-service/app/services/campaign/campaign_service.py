"""CampaignService implementing UC-033 campaign and voucher lifecycle management."""

from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.campaign import Campaign
from app.models.discount_type import DiscountType
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.models.voucher_usage import VoucherUsage
from app.schemas.campaign.campaign_create_request import CampaignCreateRequest
from app.schemas.campaign.campaign_response import CampaignResponse
from app.schemas.campaign.campaign_update_request import CampaignUpdateRequest
from app.services.voucher_hold.discount_calculator import DiscountCalculator

_ACTIVE_HOLD_STATES = [
    VoucherHoldStatus.AVAILABLE,
    VoucherHoldStatus.HELD,
    VoucherHoldStatus.PAYMENT_PENDING,
    VoucherHoldStatus.RECONCILING,
]


class CampaignService:
    """Manages campaigns and voucher codes with quota preservation (UC-033)."""

    def __init__(self, db: Session) -> None:
        """Initialize CampaignService with a SQLAlchemy session."""
        self.db = db

    def get_by_id(self, campaign_id: str) -> Campaign | None:
        """Return a non-deleted campaign by UUID."""
        return (
            self.db.query(Campaign)
            .filter(Campaign.id == campaign_id, Campaign.is_deleted.is_(False))
            .first()
        )

    def get_by_code(self, code: str) -> Campaign | None:
        """Return a non-deleted campaign by normalized uppercase code."""
        normalized = code.strip().upper()
        return (
            self.db.query(Campaign)
            .filter(Campaign.code == normalized, Campaign.is_deleted.is_(False))
            .first()
        )

    def count_committed(self, campaign_id: str) -> int:
        """Count active reserved holds plus consumed usages for quota enforcement."""
        held_count = (
            self.db.query(VoucherHold)
            .filter(
                VoucherHold.campaign_id == campaign_id,
                VoucherHold.is_deleted.is_(False),
                VoucherHold.status.in_(_ACTIVE_HOLD_STATES),
            )
            .count()
        )
        used_count = (
            self.db.query(VoucherUsage)
            .filter(
                VoucherUsage.campaign_id == campaign_id,
                VoucherUsage.is_deleted.is_(False),
            )
            .count()
        )
        return held_count + used_count

    @staticmethod
    def _validate_discount(discount_type: DiscountType, discount_value: Decimal) -> None:
        """Reject percentage discounts above 100%."""
        if discount_type == DiscountType.PERCENT and discount_value > Decimal("100"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "INVALID_DISCOUNT_VALUE",
                    "message": "Percent discount cannot exceed 100",
                },
            )

    def list_campaigns(
        self,
        *,
        branch_id: str | None = None,
        public_only: bool = False,
        active_only: bool = False,
    ) -> list[Campaign]:
        """List non-deleted campaigns ordered by priority and recency."""
        query = self.db.query(Campaign).filter(Campaign.is_deleted.is_(False))
        if public_only:
            query = query.filter(Campaign.is_public.is_(True))
        if active_only:
            query = query.filter(Campaign.is_active.is_(True))
        if branch_id is not None:
            query = query.filter((Campaign.branch_id.is_(None)) | (Campaign.branch_id == branch_id))
        return query.order_by(Campaign.priority.asc(), Campaign.created_at.desc()).all()

    def serialize_campaigns(self, campaigns: list[Campaign]) -> list[CampaignResponse]:
        """Serialize campaigns enriched with live hold/usage counts and total discount."""
        if not campaigns:
            return []
        ids = [c.id for c in campaigns]
        held_rows = (
            self.db.query(VoucherHold.campaign_id, func.count(VoucherHold.id))
            .filter(
                VoucherHold.campaign_id.in_(ids),
                VoucherHold.is_deleted.is_(False),
                VoucherHold.status.in_(_ACTIVE_HOLD_STATES),
            )
            .group_by(VoucherHold.campaign_id)
            .all()
        )
        held_map: dict[str, int] = {str(cid): int(cnt) for cid, cnt in held_rows}
        released_rows = (
            self.db.query(VoucherHold.campaign_id, func.count(VoucherHold.id))
            .filter(
                VoucherHold.campaign_id.in_(ids),
                VoucherHold.is_deleted.is_(False),
                VoucherHold.status.in_([VoucherHoldStatus.RELEASED, VoucherHoldStatus.EXPIRED]),
            )
            .group_by(VoucherHold.campaign_id)
            .all()
        )
        released_map: dict[str, int] = {str(cid): int(cnt) for cid, cnt in released_rows}
        usage_rows = (
            self.db.query(
                VoucherUsage.campaign_id,
                func.count(VoucherUsage.id),
                func.coalesce(func.sum(VoucherUsage.discount_applied), Decimal("0.00")),
            )
            .filter(VoucherUsage.campaign_id.in_(ids), VoucherUsage.is_deleted.is_(False))
            .group_by(VoucherUsage.campaign_id)
            .all()
        )
        consumed_map: dict[str, int] = {str(cid): int(cnt) for cid, cnt, _ in usage_rows}
        discount_map: dict[str, Decimal] = {
            str(cid): Decimal(str(total)) for cid, _, total in usage_rows
        }
        return [
            CampaignResponse.model_validate(c).model_copy(
                update={
                    "held_count": held_map.get(c.id, 0),
                    "consumed_count": consumed_map.get(c.id, 0),
                    "released_count": released_map.get(c.id, 0),
                    "total_discount_applied": discount_map.get(c.id, Decimal("0.00")),
                }
            )
            for c in campaigns
        ]

    def create(self, data: CampaignCreateRequest) -> Campaign:
        """Create a validated campaign/voucher code (UC-033)."""
        code = data.code.strip().upper()
        if self.db.query(Campaign).filter(Campaign.code == code).first() is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "DUPLICATE_CAMPAIGN_CODE",
                    "message": "Voucher code already exists",
                },
            )
        starts_at = DiscountCalculator.ensure_utc(data.starts_at)
        ends_at = DiscountCalculator.ensure_utc(data.ends_at)
        if ends_at <= starts_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "INVALID_DATE_RANGE", "message": "ends_at must be after starts_at"},
            )
        self._validate_discount(data.discount_type, data.discount_value)

        campaign = Campaign(
            code=code,
            name=data.name.strip(),
            branch_id=data.branch_id,
            discount_type=data.discount_type,
            discount_value=DiscountCalculator.quantize(data.discount_value),
            max_discount=(
                DiscountCalculator.quantize(data.max_discount)
                if data.max_discount is not None
                else None
            ),
            min_order_amount=DiscountCalculator.quantize(data.min_order_amount),
            starts_at=starts_at,
            ends_at=ends_at,
            usage_limit=data.usage_limit,
            priority=data.priority,
            is_public=data.is_public,
            is_active=data.is_active,
            is_deleted=False,
            version=1,
        )
        self.db.add(campaign)
        self.db.commit()
        self.db.refresh(campaign)
        return campaign

    def update(self, campaign_id: str, data: CampaignUpdateRequest) -> Campaign:
        """Update campaign rules while protecting committed holds & usage history."""
        campaign = self.get_by_id(campaign_id)
        if campaign is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        new_starts = (
            DiscountCalculator.ensure_utc(data.starts_at)
            if data.starts_at is not None
            else DiscountCalculator.ensure_utc(campaign.starts_at)
        )
        new_ends = (
            DiscountCalculator.ensure_utc(data.ends_at)
            if data.ends_at is not None
            else DiscountCalculator.ensure_utc(campaign.ends_at)
        )
        if new_ends <= new_starts:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "INVALID_DATE_RANGE", "message": "ends_at must be after starts_at"},
            )
        new_type = data.discount_type or campaign.discount_type
        new_value = data.discount_value or campaign.discount_value
        self._validate_discount(new_type, new_value)

        if data.usage_limit is not None:
            committed = self.count_committed(campaign.id)
            if data.usage_limit < committed:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail={
                        "code": "USAGE_LIMIT_BELOW_COMMITTED",
                        "message": f"usage_limit cannot be below committed count ({committed})",
                    },
                )
            campaign.usage_limit = data.usage_limit

        self._apply_optional_fields(campaign, data)
        campaign.version += 1
        self.db.commit()
        self.db.refresh(campaign)
        return campaign

    @staticmethod
    def _apply_optional_fields(campaign: Campaign, data: CampaignUpdateRequest) -> None:
        """Apply validated optional fields onto a Campaign model."""
        if data.name is not None:
            campaign.name = data.name.strip()
        if "branch_id" in data.model_fields_set:
            campaign.branch_id = data.branch_id
        if data.discount_type is not None:
            campaign.discount_type = data.discount_type
        if data.discount_value is not None:
            campaign.discount_value = DiscountCalculator.quantize(data.discount_value)
        if "max_discount" in data.model_fields_set:
            campaign.max_discount = (
                DiscountCalculator.quantize(data.max_discount)
                if data.max_discount is not None
                else None
            )
        CampaignService._apply_schedule_and_flags(campaign, data)

    @staticmethod
    def _apply_schedule_and_flags(campaign: Campaign, data: CampaignUpdateRequest) -> None:
        """Apply schedule dates, minimum order, priority, and visibility flags."""
        if data.min_order_amount is not None:
            campaign.min_order_amount = DiscountCalculator.quantize(data.min_order_amount)
        if data.starts_at is not None:
            campaign.starts_at = DiscountCalculator.ensure_utc(data.starts_at)
        if data.ends_at is not None:
            campaign.ends_at = DiscountCalculator.ensure_utc(data.ends_at)
        if data.priority is not None:
            campaign.priority = data.priority
        if data.is_public is not None:
            campaign.is_public = data.is_public
        if data.is_active is not None:
            campaign.is_active = data.is_active

    def end_campaign(self, campaign_id: str) -> Campaign:
        """Deactivate a campaign while keeping committed holds & consumed history intact."""
        campaign = self.get_by_id(campaign_id)
        if campaign is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        campaign.is_active = False
        campaign.version += 1
        self.db.commit()
        self.db.refresh(campaign)
        return campaign

    def soft_delete(self, campaign_id: str) -> None:
        """Soft-delete a campaign without destroying hold/usage audit trails (BR-017)."""
        campaign = self.get_by_id(campaign_id)
        if campaign is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        campaign.is_deleted = True
        campaign.is_active = False
        self.db.commit()
