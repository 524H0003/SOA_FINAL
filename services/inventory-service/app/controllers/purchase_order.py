"""PurchaseOrderController implementing UC-042 PO create, receive, and cancel."""

from fastapi import Depends, Header, HTTPException, Query, Request, Response, status
from fastapi_controllers import get, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import SUPPLIER_MANAGE
from sqlalchemy.orm import Session

from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.models.purchase_order_status import PurchaseOrderStatus
from app.schemas.procurement.purchase_order_create_request import (
    PurchaseOrderCreateRequest,
)
from app.schemas.procurement.purchase_order_receive_request import (
    PurchaseOrderReceiveRequest,
)
from app.schemas.procurement.purchase_order_response import PurchaseOrderResponse
from app.services.procurement.purchase_order_service import PurchaseOrderService


@router(prefix="/api/v1/purchase-orders")
class PurchaseOrderController:
    """Purchase order lifecycle endpoints guarded by SUPPLIER_MANAGE + branch scope (UC-042)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
    ) -> None:
        """Initialize PurchaseOrderController."""
        self.service = PurchaseOrderService(db)
        self.auth = AuthGuard(auth_client)

    @get(
        "",
        response_model=list[PurchaseOrderResponse],
        summary="List Purchase Orders (UC-042)",
    )
    async def list_purchase_orders(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        po_status: PurchaseOrderStatus | None = Query(None, alias="status"),
    ) -> list[PurchaseOrderResponse]:
        """List branch-scoped purchase orders filtered by status."""
        claims = await self.auth.require_permission(request, SUPPLIER_MANAGE)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return self.service.list_purchase_orders(branch_id=effective_branch, po_status=po_status)

    @get(
        "/{po_id}",
        response_model=PurchaseOrderResponse,
        summary="Get Purchase Order (UC-042)",
    )
    async def get_purchase_order(self, po_id: str, request: Request) -> PurchaseOrderResponse:
        """Retrieve a purchase order by UUID within caller branch scope."""
        claims = await self.auth.require_permission(request, SUPPLIER_MANAGE)
        po = self.service.get_response_by_id(po_id)
        if po is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "PO_NOT_FOUND", "message": "Purchase order not found"},
            )
        self.auth.enforce_branch_scope(claims, po.branch_id)
        return po

    @post(
        "",
        response_model=PurchaseOrderResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Purchase Order (UC-042)",
    )
    async def create_purchase_order(
        self,
        body: PurchaseOrderCreateRequest,
        request: Request,
        response: Response,
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> PurchaseOrderResponse:
        """Create a PENDING purchase order idempotently."""
        claims = await self.auth.require_permission(request, SUPPLIER_MANAGE)
        self.auth.enforce_branch_scope(claims, body.branch_id)
        po, created = self.service.create(body, idempotency_key=idempotency_key)
        if not created:
            response.status_code = status.HTTP_200_OK
        return po

    @post(
        "/{po_id}/receive",
        response_model=PurchaseOrderResponse,
        summary="Receive Purchase Order Delivery (UC-042)",
    )
    async def receive_purchase_order(
        self,
        po_id: str,
        body: PurchaseOrderReceiveRequest,
        request: Request,
    ) -> PurchaseOrderResponse:
        """Verify actual received counts, create receipt+ledger, and mark PO RECEIVED."""
        claims = await self.auth.require_permission(request, SUPPLIER_MANAGE)
        existing = self.service.get_by_id(po_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "PO_NOT_FOUND", "message": "Purchase order not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        return self.service.receive(po_id, body, received_by=claims.sub)

    @post(
        "/{po_id}/cancel",
        response_model=PurchaseOrderResponse,
        summary="Cancel Pending Purchase Order (UC-042)",
    )
    async def cancel_purchase_order(
        self,
        po_id: str,
        request: Request,
    ) -> PurchaseOrderResponse:
        """Cancel a PENDING purchase order without changing stock."""
        claims = await self.auth.require_permission(request, SUPPLIER_MANAGE)
        existing = self.service.get_by_id(po_id)
        if existing is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "PO_NOT_FOUND", "message": "Purchase order not found"},
            )
        self.auth.enforce_branch_scope(claims, existing.branch_id)
        return self.service.cancel(po_id)
