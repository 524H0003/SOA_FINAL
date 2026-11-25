"""Campaign service layer."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models.campaign import Campaign
from app.models.campaign_status import CampaignStatus
from app.schemas.campaign.campaign_schemas import CampaignCreateRequest
from app.schemas.campaign.campaign_update_request import CampaignUpdateRequest


class CampaignService:
    """Service for campaign operations."""

    def __init__(self, db: Session) -> None:
        """Initialize service with database session."""
        self.db = db

    def create_campaign(self, request: CampaignCreateRequest) -> Campaign:
        """Create a new campaign."""
        campaign = Campaign(
            code=request.code,
            name=request.name,
            description=request.description,
            discount_type=request.discount_type,
            discount_value=request.discount_value,
            min_order_amount=request.min_order_amount,
            max_discount_amount=request.max_discount_amount,
            usage_limit=request.usage_limit,
            priority=request.priority,
            status=CampaignStatus.DRAFT,
            valid_from=request.valid_from,
            valid_until=request.valid_until,
        )
        self.db.add(campaign)
        self.db.commit()
        self.db.refresh(campaign)
        return campaign

    def get_campaign(self, campaign_id: str) -> Campaign | None:
        """Get campaign by ID."""
        return self.db.query(Campaign).filter(Campaign.id == campaign_id).first()

    def get_campaign_by_code(self, code: str) -> Campaign | None:
        """Get campaign by code."""
        return self.db.query(Campaign).filter(Campaign.code == code).first()

    def list_campaigns(
        self, skip: int = 0, limit: int = 100, status: CampaignStatus | None = None
    ) -> list[Campaign]:
        """List all campaigns with pagination."""
        query = self.db.query(Campaign)
        if status:
            query = query.filter(Campaign.status == status)
        return query.offset(skip).limit(limit).all()

    def list_active_campaigns(self, skip: int = 0, limit: int = 100) -> list[Campaign]:
        """List active and valid campaigns."""
        now = datetime.now(UTC)
        return (
            self.db.query(Campaign)
            .filter(
                Campaign.status == CampaignStatus.ACTIVE,
                Campaign.valid_from <= now,
                Campaign.valid_until >= now,
            )
            .offset(skip)
            .limit(limit)
            .all()
        )

    def update_campaign(self, campaign_id: str, request: CampaignUpdateRequest) -> Campaign | None:
        """Update campaign fields."""
        campaign = self.get_campaign(campaign_id)
        if campaign:
            update_data = request.model_dump(exclude_unset=True)
            for key, value in update_data.items():
                if hasattr(campaign, key):
                    setattr(campaign, key, value)
            self.db.commit()
            self.db.refresh(campaign)
        return campaign

    def activate_campaign(self, campaign_id: str) -> Campaign | None:
        """Activate a campaign."""
        campaign = self.get_campaign(campaign_id)
        if campaign:
            campaign.status = CampaignStatus.ACTIVE
            self.db.commit()
            self.db.refresh(campaign)
        return campaign

    def pause_campaign(self, campaign_id: str) -> Campaign | None:
        """Pause a campaign."""
        campaign = self.get_campaign(campaign_id)
        if campaign:
            campaign.status = CampaignStatus.PAUSED
            self.db.commit()
            self.db.refresh(campaign)
        return campaign

    def end_campaign(self, campaign_id: str) -> Campaign | None:
        """End a campaign."""
        campaign = self.get_campaign(campaign_id)
        if campaign:
            campaign.status = CampaignStatus.ENDED
            self.db.commit()
            self.db.refresh(campaign)
        return campaign

    def archive_campaign(self, campaign_id: str) -> Campaign | None:
        """Archive a campaign (soft delete)."""
        campaign = self.get_campaign(campaign_id)
        if campaign:
            campaign.status = CampaignStatus.ARCHIVED
            self.db.commit()
            self.db.refresh(campaign)
        return campaign

    def delete_campaign(self, campaign_id: str) -> bool:
        """Delete campaign (hard delete - use with caution)."""
        campaign = self.get_campaign(campaign_id)
        if campaign:
            self.db.delete(campaign)
            self.db.commit()
            return True
        return False
