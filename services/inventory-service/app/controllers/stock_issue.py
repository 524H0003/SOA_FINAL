"""StockIssueController implementing UC-022 operational issue and kitchen pick confirmation."""

from fastapi import Depends, HTTPException, Query, Request, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN, ORDER_PROCESS
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.stock.stock_issue_create_request import StockIssueCreateRequest
from app.schemas.stock.stock_issue_response import StockIssueResponse
from app.services.stock.stock_issue_service import StockIssueService
from app.services.warehouse.warehouse_service import WarehouseService


@router(prefix="/api/v1/stock-issues")
class StockIssueController:
    """Two-step stock issue and kitchen pick confirmation endpoints (UC-022)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize StockIssueController."""
        self.service = StockIssueService(db)
        self.warehouse_service = WarehouseService(db)
        self.auth = AuthGuard(auth_client)

    @post(
        "",
        response_model=StockIssueResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Stock Issue / Kitchen Pick (UC-022)",
    )
    async def create_issue(
        self,
        body: StockIssueCreateRequest,
        request: Request,
    ) -> StockIssueResponse:
        """Create a DRAFT stock issue or kitchen order pick request."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        self.auth.enforce_branch_scope(claims, body.branch_id)
        return StockIssueResponse.model_validate(
            self.service.create_issue(body, issued_by=claims.sub)
        )

    @post(
        "/{issue_id}/confirm",
        response_model=StockIssueResponse,
        summary="Confirm Stock Issue / Kitchen Pick (UC-022)",
    )
    async def confirm_issue(self, issue_id: str, request: Request) -> StockIssueResponse:
        """Confirm issue/pick without double-deducting already-consumed order holds."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        existing = self.service.get_by_id(issue_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCK_ISSUE_NOT_FOUND",
                    "message": "Stock issue not found",
                },
            )
        warehouse = self.warehouse_service.get_by_id(existing.warehouse_id)
        if warehouse is not None:
            self.auth.enforce_branch_scope(claims, warehouse.branch_id)
        return StockIssueResponse.model_validate(
            self.service.confirm_issue(issue_id, confirmed_by=claims.sub)
        )

    @get(
        "",
        response_model=list[StockIssueResponse],
        summary="List Stock Issues (UC-022)",
    )
    async def list_issues(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[StockIssueResponse]:
        """List stock issues within caller branch scope."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return [
            StockIssueResponse.model_validate(i)
            for i in self.service.list_issues(branch_id=effective_branch)
        ]

    @get("/{issue_id}", response_model=StockIssueResponse, summary="Get Stock Issue")
    async def get_issue(self, issue_id: str, request: Request) -> StockIssueResponse:
        """Retrieve a stock issue by UUID within branch scope."""
        claims = await self.auth.require_any_permission(request, [INVENTORY_MAN, ORDER_PROCESS])
        issue = self.service.get_by_id(issue_id)
        if issue is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "STOCK_ISSUE_NOT_FOUND",
                    "message": "Stock issue not found",
                },
            )
        warehouse = self.warehouse_service.get_by_id(issue.warehouse_id)
        if warehouse is not None:
            self.auth.enforce_branch_scope(claims, warehouse.branch_id)
        return StockIssueResponse.model_validate(issue)
