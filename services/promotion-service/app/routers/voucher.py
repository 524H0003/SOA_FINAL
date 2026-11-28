"""VoucherController implementing /api/v1/vouchers endpoints for UC-034 and UC-035."""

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


@router(prefix="/api/v1/vouchers")
class VoucherController:
    """Voucher catalog and management endpoints backed by campaigns table (UC-034, UC-035)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize VoucherController with CampaignService and AuthGuard."""
        self.service = CampaignService(db)
        self.auth = AuthGuard(auth_client)

    @get("", response_model=list[CampaignResponse], summary="List Public or Managed Vouchers")
    async def list_vouchers(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[CampaignResponse]:
        """Return public active vouchers for diners/POS or all branch vouchers for marketers."""
        claims = await self.auth.get_optional_claims(request)
        if claims is not None and has_permission(claims.permissions_bitmask, PROMO_MANAGE):
            effective_branch = branch_id or claims.branch_id
            if effective_branch is not None:
                self.auth.enforce_branch_scope(claims, effective_branch)
            return [
                CampaignResponse.model_validate(c)
                for c in self.service.list_campaigns(branch_id=effective_branch)
            ]
        return [
            CampaignResponse.model_validate(c)
            for c in self.service.list_campaigns(
                branch_id=branch_id,
                public_only=True,
                active_only=True,
            )
        ]

    @post(
        "",
        response_model=CampaignResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Voucher (UC-034)",
    )
    async def create_voucher(
        self,
        body: CampaignCreateRequest,
        request: Request,
    ) -> CampaignResponse:
        """Create a voucher rule (PROMO_MANAGE)."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return CampaignResponse.model_validate(self.service.create(body))

    @patch("/{voucher_id}", response_model=CampaignResponse, summary="Update Voucher (UC-034)")
    async def update_voucher(
        self,
        voucher_id: str,
        body: CampaignUpdateRequest,
        request: Request,
    ) -> CampaignResponse:
        """Update voucher rule configuration (PROMO_MANAGE)."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        existing = self.service.get_by_id(voucher_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "VOUCHER_NOT_FOUND", "message": "Voucher not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        return CampaignResponse.model_validate(self.service.update(voucher_id, body))

    @delete(
        "/{voucher_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary="Soft Delete Voucher (UC-034)",
    )
    async def delete_voucher(self, voucher_id: str, request: Request) -> None:
        """Soft-delete voucher preserving committed history."""
        claims = await self.auth.require_permission(request, PROMO_MANAGE)
        existing = self.service.get_by_id(voucher_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "VOUCHER_NOT_FOUND", "message": "Voucher not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        self.service.soft_delete(voucher_id)
