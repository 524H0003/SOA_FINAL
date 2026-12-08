"""StockReceiptController implementing UC-021 idempotent inbound receiving."""

from fastapi import Depends, Header, HTTPException, Query, Request, Response, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import INVENTORY_MAN
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.schemas.stock.stock_receipt_create_request import StockReceiptCreateRequest
from app.schemas.stock.stock_receipt_response import StockReceiptResponse
from app.services.stock.stock_receipt_service import StockReceiptService
from app.services.warehouse.warehouse_service import WarehouseService


@router(prefix="/api/v1/receipts")
class StockReceiptController:
    """Inbound stock receipt endpoints guarded by INVENTORY_MAN and branch scope (UC-021)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize StockReceiptController."""
        self.service = StockReceiptService(db)
        self.warehouse_service = WarehouseService(db)
        self.auth = AuthGuard(auth_client)

    @post(
        "",
        response_model=StockReceiptResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Receive Inbound Stock (UC-021)",
    )
    async def create_receipt(
        self,
        body: StockReceiptCreateRequest,
        request: Request,
        response: Response,
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> StockReceiptResponse:
        """Record inbound lots, increase physical stock, and write ledger idempotently."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        receipt, created = self.service.create_receipt(
            body,
            received_by=claims.sub,
            idempotency_key=idempotency_key,
        )
        if not created:
            response.status_code = status.HTTP_200_OK
        return receipt

    @get(
        "",
        response_model=list[StockReceiptResponse],
        summary="List Stock Receipts (UC-021)",
    )
    async def list_receipts(
        self,
        request: Request,
        branch_id: str | None = Query(None),
    ) -> list[StockReceiptResponse]:
        """List inbound stock receipts within branch scope."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return self.service.list_receipts(branch_id=effective_branch)

    @get(
        "/{receipt_id}",
        response_model=StockReceiptResponse,
        summary="Get Stock Receipt",
    )
    async def get_receipt(self, receipt_id: str, request: Request) -> StockReceiptResponse:
        """Retrieve a single inbound stock receipt within branch scope."""
        claims = await self.auth.require_permission(request, INVENTORY_MAN)
        receipt = self.service.get_by_id(receipt_id)
        if receipt is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={
                    "code": "RECEIPT_NOT_FOUND",
                    "message": "Stock receipt not found",
                },
            )
        warehouse = self.warehouse_service.get_by_id(receipt.warehouse_id)
        if warehouse is not None:
            self.auth.enforce_branch_scope(claims, warehouse.branch_id)
        return self.service.serialize(receipt)
