"""Campaign router using fastapi-controllers."""

from fastapi import Depends, HTTPException, Query, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.campaign_status import CampaignStatus
from app.schemas.campaign.campaign_response import CampaignResponse
from app.schemas.campaign.campaign_schemas import CampaignCreateRequest
from app.schemas.campaign.campaign_update_request import CampaignUpdateRequest
from app.services.campaign.campaign_service import CampaignService


@router(prefix="/api/v1/campaigns", tags=["Campaigns"])
class CampaignController:
    """Controller for campaign endpoints."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize controller with database session."""
        self.service = CampaignService(db)

    @post("", response_model=CampaignResponse, status_code=status.HTTP_201_CREATED)
    def create_campaign(self, request: CampaignCreateRequest) -> CampaignResponse:
        """Create a new campaign."""
        campaign = self.service.create_campaign(request)
        return CampaignResponse.model_validate(campaign)

    @get("", response_model=list[CampaignResponse])
    def list_campaigns(
        self,
        skip: int = 0,
        limit: int = 100,
        status: CampaignStatus | None = Query(None),
    ) -> list[CampaignResponse]:
        """List all campaigns."""
        campaigns = self.service.list_campaigns(skip, limit, status)
        return [CampaignResponse.model_validate(c) for c in campaigns]

    @get("/active", response_model=list[CampaignResponse])
    def list_active_campaigns(self, skip: int = 0, limit: int = 100) -> list[CampaignResponse]:
        """List active and valid campaigns."""
        campaigns = self.service.list_active_campaigns(skip, limit)
        return [CampaignResponse.model_validate(c) for c in campaigns]

    @get("/{campaign_id}", response_model=CampaignResponse)
    def get_campaign(self, campaign_id: str) -> CampaignResponse:
        """Get campaign by ID."""
        campaign = self.service.get_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @get("/code/{code}", response_model=CampaignResponse)
    def get_campaign_by_code(self, code: str) -> CampaignResponse:
        """Get campaign by code."""
        campaign = self.service.get_campaign_by_code(code)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @put("/{campaign_id}", response_model=CampaignResponse)
    def update_campaign(self, campaign_id: str, request: CampaignUpdateRequest) -> CampaignResponse:
        """Update campaign."""
        campaign = self.service.update_campaign(campaign_id, request)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @post("/{campaign_id}/activate", response_model=CampaignResponse)
    def activate_campaign(self, campaign_id: str) -> CampaignResponse:
        """Activate a campaign."""
        campaign = self.service.activate_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @post("/{campaign_id}/pause", response_model=CampaignResponse)
    def pause_campaign(self, campaign_id: str) -> CampaignResponse:
        """Pause a campaign."""
        campaign = self.service.pause_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @post("/{campaign_id}/end", response_model=CampaignResponse)
    def end_campaign(self, campaign_id: str) -> CampaignResponse:
        """End a campaign."""
        campaign = self.service.end_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @post("/{campaign_id}/archive", response_model=CampaignResponse)
    def archive_campaign(self, campaign_id: str) -> CampaignResponse:
        """Archive a campaign (soft delete)."""
        campaign = self.service.archive_campaign(campaign_id)
        if not campaign:
            raise HTTPException(status_code=404, detail="Campaign not found")
        return CampaignResponse.model_validate(campaign)

    @delete("/{campaign_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_campaign(self, campaign_id: str) -> None:
        """Delete campaign (hard delete - use with caution)."""
        if not self.service.delete_campaign(campaign_id):
            raise HTTPException(status_code=404, detail="Campaign not found")
