"""CampaignController implementing UC-033 campaign management endpoints."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import delete, get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import PROMO_MANAGE, has_permission
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.campaign.campaign_create_request import CampaignCreateRequest
from app.schemas.campaign.campaign_response import CampaignResponse
from app.schemas.campaign.campaign_update_request import CampaignUpdateRequest
from app.services.campaign.campaign_service import CampaignService


@router(prefix="/api/v1/campaigns")
class CampaignController:
    """CRUD and end-campaign endpoints for promotion campaigns (UC-033)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize CampaignController with DB session and AuthGuard."""
        self.service = CampaignService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[CampaignResponse], summary="List Campaigns (UC-033)")
    async def list_campaigns(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        active_only: bool = Query(False),
    ) -> list[CampaignResponse]:
        """List campaigns; unauthenticated or non-promo callers see active public vouchers only."""
        claims = await self.auth.get_optional_claims(request)
        if claims is not None and has_permission(claims.permissions_bitmask, PROMO_MANAGE):
            effective_branch = branch_id or claims.branch_id
            if effective_branch is not None:
                self.auth.enforce_branch_scope(claims, effective_branch)
            items = self.service.list_campaigns(
                branch_id=effective_branch,
                active_only=active_only,
            )
            return [CampaignResponse.model_validate(c) for c in items]
        items = self.service.list_campaigns(
            branch_id=branch_id,
            public_only=True,
            active_only=True,
        )
        return [CampaignResponse.model_validate(c) for c in items]

    @get("/{campaign_id}", response_model=CampaignResponse, summary="Get Campaign (UC-033)")
    async def get_campaign(self, campaign_id: str, request: Request) -> CampaignResponse:
        """Retrieve a single campaign by ID."""
        await self.auth.require_permission(request, PROMO_MANAGE)
        campaign = self.service.get_by_id(campaign_id)
        if campaign is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        return CampaignResponse.model_validate(campaign)

    @post(
        "",
        response_model=CampaignResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Campaign (UC-033)",
    )
    async def create_campaign(
        self,
        body: CampaignCreateRequest,
        request: Request,
    ) -> CampaignResponse:
        """Create a new promotion campaign/voucher (PROMO_MANAGE)."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return CampaignResponse.model_validate(self.service.create(body))

    @patch("/{campaign_id}", response_model=CampaignResponse, summary="Update Campaign (UC-033)")
    async def update_campaign(
        self,
        campaign_id: str,
        body: CampaignUpdateRequest,
        request: Request,
    ) -> CampaignResponse:
        """Update campaign rules while protecting committed holds & usage history."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        existing = self.service.get_by_id(campaign_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        return CampaignResponse.model_validate(self.service.update(campaign_id, body))

    @post("/{campaign_id}/end", response_model=CampaignResponse, summary="End Campaign (UC-033)")
    async def end_campaign(self, campaign_id: str, request: Request) -> CampaignResponse:
        """End a campaign immediately while preserving existing holds and usages."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        existing = self.service.get_by_id(campaign_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        return CampaignResponse.model_validate(self.service.end_campaign(campaign_id))

    @delete(
        "/{campaign_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Campaign (UC-033)",
    )
    async def delete_campaign(self, campaign_id: str, request: Request) -> None:
        """Soft-delete a campaign preserving audit history (BR-017)."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        existing = self.service.get_by_id(campaign_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CAMPAIGN_NOT_FOUND", "message": "Campaign not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        self.service.soft_delete(campaign_id)
