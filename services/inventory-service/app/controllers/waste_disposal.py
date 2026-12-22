"""WasteDisposalController implementing UC-039 waste and spoilage vouchers."""

from fastapi import Depends, Query, Request, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.waste.waste_disposal_create_request import WasteDisposalCreateRequest
from app.schemas.waste.waste_disposal_response import WasteDisposalResponse
from app.services.waste.waste_disposal_service import WasteDisposalService


@router(prefix="/api/v1/waste-disposals")
class WasteDisposalController:
    """Direct waste/spoilage disposal endpoints guarded by INVENTORY_MAN (UC-039)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize WasteDisposalController."""
        self.service = WasteDisposalService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "",
        response_model=list[WasteDisposalResponse],
        summary="List Waste Disposals (UC-039)",
    )
    async def list_disposals(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[WasteDisposalResponse]:
        """List waste disposal vouchers within caller branch scope."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return [
            WasteDisposalResponse.model_validate(d)
            for d in self.service.list_disposals(branch_id=effective_branch)
        ]

    @post(
        "",
        response_model=WasteDisposalResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Waste Disposal Voucher (UC-039)",
    )
    async def create_disposal(
        self,
        body: WasteDisposalCreateRequest,
        request: Request,
    ) -> WasteDisposalResponse:
        """Deduct available physical stock, write StockLedger, and save WasteDisposal."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return WasteDisposalResponse.model_validate(
            self.service.create_disposal(body, disposed_by=claims.sub)
        )
