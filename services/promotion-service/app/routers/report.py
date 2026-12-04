"""ReportController implementing UC-040 Revenue, BOM Cost Matrix, and Tip Pool Facade."""

from datetime import UTC, date, datetime, timedelta

from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.order_client import OrderClient, get_order_client
from app.clients.payment_client import PaymentClient, get_payment_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.report.revenue_cost_matrix_response import RevenueCostMatrixResponse
from app.services.report.report_service import ReportService
from app.services.voucher_hold.discount_calculator import DiscountCalculator
from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import get, router
from sqlalchemy.orm import Session

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import REPORT_VIEW


@router(prefix="/api/v1/reports")
class ReportController:
    """Read-only Reporting Facade aggregating Order, Inventory, Payment, and Promotion."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        order_client: OrderClient = Depends(get_order_client),
        inventory_client: InventoryClient = Depends(get_inventory_client),
        payment_client: PaymentClient = Depends(get_payment_client),
    ) -> None:
        """Initialize ReportController with peer read-only clients and AuthGuard."""
        self.service = ReportService(
            db,
            order_client=order_client,
            inventory_client=inventory_client,
            payment_client=payment_client,
        )
        self.auth = AuthGuard(auth_client)

    @get(
        "/revenue-cost-matrix",
        response_model=RevenueCostMatrixResponse,
        summary="Daily Revenue, BOM Cost Matrix, and Tip Pool (UC-040)",
    )
    async def revenue_cost_matrix(
        self,
        request: Request,
        branch_id: str | None = Query(default=None),
        from_date: date | None = Query(default=None, alias="from"),
        to_date: date | None = Query(default=None, alias="to"),
    ) -> RevenueCostMatrixResponse:
        """Aggregate net revenue, voucher cost, BOM cost, gross profit, and separated Tip Pool."""
        claims = await self.auth.require_permission(request, REPORT_VIEW)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "BRANCH_ID_REQUIRED", "message": "branch_id query param required"},
            )
        self.auth.enforce_branch_scope(claims, effective_branch)
        today_vn = DiscountCalculator.to_vn_date(datetime.now(UTC))
        start = from_date or (today_vn - timedelta(days=6))
        end = to_date or today_vn
        request_id = getattr(request.state, "request_id", None)
        return await self.service.revenue_cost_matrix(
            branch_id=effective_branch,
            from_date=start,
            to_date=end,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )
