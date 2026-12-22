"""StockAdjustmentController implementing UC-024 approved variance adjustments."""

from fastapi import Depends, Query, Request, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.stock.stock_adjustment_create_request import (
    StockAdjustmentCreateRequest,
)
from app.schemas.stock.stock_adjustment_response import StockAdjustmentResponse
from app.services.stock.stock_adjustment_service import StockAdjustmentService


@router(prefix="/api/v1/stock-adjustments")
class StockAdjustmentController:
    """Approved variance adjustment endpoints with optimistic lock and hold check (UC-024)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize StockAdjustmentController."""
        self.service = StockAdjustmentService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "",
        response_model=list[StockAdjustmentResponse],
        summary="List Stock Adjustments",
    )
    async def list_adjustments(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[StockAdjustmentResponse]:
        """List approved stock adjustments within branch scope."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return [
            StockAdjustmentResponse.model_validate(a)
            for a in self.service.list_adjustments(branch_id=effective_branch)
        ]

    @post(
        "",
        response_model=StockAdjustmentResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Apply Approved Stock Variance Adjustment (UC-024)",
    )
    async def create_adjustment(
        self,
        body: StockAdjustmentCreateRequest,
        request: Request,
    ) -> StockAdjustmentResponse:
        """Apply an approved variance checking version lock and reserved_quantity."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return StockAdjustmentResponse.model_validate(
            self.service.create_adjustment(body, approved_by=claims.sub)
        )
