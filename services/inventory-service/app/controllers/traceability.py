"""TraceabilityController for end-to-end ingredient traceability (UC-043)."""

from fastapi import Depends, Query, Request
from fastapi_controllers import get, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.traceability.stock_by_lot_response import StockByLotResponse
from app.schemas.traceability.traceability_lot_response import TraceabilityLotResponse
from app.schemas.traceability.traceability_order_response import (
    TraceabilityOrderResponse,
)
from app.services.traceability.traceability_service import TraceabilityService


@router(prefix="/api/v1/traceability")
class TraceabilityController:
    """End-to-end ingredient traceability endpoints (UC-043)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize TraceabilityController."""
        self.service = TraceabilityService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "/order/{order_id}",
        response_model=TraceabilityOrderResponse,
        summary="Trace Ingredient Flow by Order (UC-043)",
    )
    async def trace_by_order(
        self,
        order_id: str,
        request: Request,
    ) -> TraceabilityOrderResponse:
        """Trace ingredient flow for a specific order.

        Returns chain: Order -> StockHold (HOLD_CONSUME ledger) /
        StockIssue -> Stock -> StockReceiptLine -> StockReceipt -> Supplier
        """
        await self.auth.require_permission(request, INVENTORY_MAN)
        # Branch scope is enforced by the service through warehouse relationships
        result = self.service.trace_by_order(order_id)
        return TraceabilityOrderResponse(**result)

    @get(
        "/lot/{lot_no}",
        response_model=TraceabilityLotResponse,
        summary="Trace Ingredient Flow by Lot Number (UC-043)",
    )
    async def trace_by_lot(
        self,
        lot_no: str,
        request: Request,
    ) -> TraceabilityLotResponse:
        """Trace ingredient flow for a specific lot number.

        Returns chain: StockReceiptLine (lot) -> StockReceipt -> Supplier
        And forward: StockTransferLine (lot) -> StockTransfer
        """
        await self.auth.require_permission(request, INVENTORY_MAN)
        result = self.service.trace_by_lot(lot_no)
        return TraceabilityLotResponse(**result)


@router(prefix="/api/v1/stock")
class StockByLotController:
    """Stock query by lot number endpoints."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize StockByLotController."""
        self.service = TraceabilityService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "/by-lot",
        response_model=StockByLotResponse,
        summary="Get Current Stock Balances by Lot Number (UC-043)",
    )
    async def get_stock_by_lot(
        self,
        request: Request,
        lot_no: str = Query(..., description="Lot number to query"),
        branch_id: str | None = Query(None, description="Filter by branch"),
        warehouse_type: str | None = Query(
            None, description="Filter by warehouse type (MAIN/KITCHEN)"
        ),
    ) -> StockByLotResponse:
        """Get current stock balances for a specific lot number across warehouses."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)

        stocks = self.service.get_stock_by_lot(
            lot_no=lot_no,
            branch_id=effective_branch,
            warehouse_type=warehouse_type,
        )
        return StockByLotResponse(lot_no=lot_no, stocks=stocks)
