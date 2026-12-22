"""StockController implementing UC-025 stock visibility, low-stock alerts, and ledger."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import get, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import (
    INVENTORY_MAN,
    ORDER_PROCESS,
    REPORT_VIEW,
    SHELF_LIFE_CONFIG,
)
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.warehouse_type import WarehouseType
from app.schemas.stock.stock_ledger_response import StockLedgerResponse
from app.schemas.stock.stock_query_response import StockQueryResponse
from app.services.stock.stock_query_service import StockQueryService


@router(prefix="/api/v1/stock")
class StockController:
    """Read-only branch stock balance, low-stock alert, and ledger endpoints (UC-025)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize StockController."""
        self.service = StockQueryService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "",
        response_model=StockQueryResponse,
        summary="Query Branch Stock and Low-Stock Alerts (UC-025)",
    )
    async def query_stock(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        q: str | None = Query(None),
        low_stock_only: bool = Query(False),
        warehouse_type: WarehouseType | None = Query(None),
        warehouse_id: str | None = Query(None),
    ) -> StockQueryResponse:
        """Return physical, reserved, available stock and low-stock flags for a branch.

        If warehouse_id is provided, filters to that specific warehouse.
        If warehouse_type is provided, filters to that specific warehouse type (MAIN or KITCHEN).
        Otherwise, uses the default warehouse for the branch.
        """
        claims = await self.auth.require_any_permission(
            request,
            [INVENTORY_MAN, REPORT_VIEW, ORDER_PROCESS, SHELF_LIFE_CONFIG],
        )
        effective_branch = branch_id or claims.branch_id
        if effective_branch is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "BRANCH_ID_REQUIRED",
                    "message": "branch_id query param required",
                },
            )
        self.auth.enforce_branch_scope(claims, effective_branch)
        return self.service.query_stock(
            effective_branch,
            keyword=q,
            low_stock_only=low_stock_only,
            warehouse_type=warehouse_type,
            warehouse_id=warehouse_id,
        )

    @get(
        "/ledger",
        response_model=list[StockLedgerResponse],
        summary="Query Immutable Stock Ledger (UC-025)",
    )
    async def list_ledger(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        ingredient_id: str | None = Query(None),
        warehouse_type: WarehouseType | None = Query(None),
        warehouse_id: str | None = Query(None),
    ) -> list[StockLedgerResponse]:
        """List immutable stock_ledger audit movements within branch scope.

        If warehouse_id is provided, filters to that specific warehouse.
        If warehouse_type is provided, filters to that specific warehouse type (MAIN or KITCHEN).
        Otherwise, uses the default warehouse for the branch.
        """
        claims = await self.auth.require_any_permission(
            request,
            [INVENTORY_MAN, REPORT_VIEW, ORDER_PROCESS, SHELF_LIFE_CONFIG],
        )
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        entries = self.service.list_ledger(
            branch_id=effective_branch,
            ingredient_id=ingredient_id,
            warehouse_type=warehouse_type,
            warehouse_id=warehouse_id,
        )
        return [StockLedgerResponse.model_validate(e) for e in entries]
