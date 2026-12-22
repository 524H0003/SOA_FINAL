"""OrderController implementing UC-013..UC-017 quote, requote, cancel, track, and KDS."""

from fastapi import Depends, Header, HTTPException, Query, Request, status
from fastapi_controllers import get, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import (
    MENU_MANAGE,
    ORDER_CREATE,
    ORDER_PROCESS,
    PAYMENT_MAN,
    REPORT_VIEW,
    has_any_permission,
)
from sqlalchemy.orm import Session

from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.payment_client import PaymentClient, get_payment_client
from app.clients.promotion_client import PromotionClient, get_promotion_client
from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.core.order_access import OrderAccessGuard
from app.models.order_status import OrderStatus
from app.schemas.order.order_cancel_request import OrderCancelRequest
from app.schemas.order.order_deliver_request import OrderDeliverRequest
from app.schemas.order.order_line_ready_request import OrderLineReadyRequest
from app.schemas.order.order_payment_lock_request import OrderPaymentLockRequest
from app.schemas.order.order_quote_request import OrderQuoteRequest
from app.schemas.order.order_requote_request import OrderRequoteRequest
from app.schemas.order.order_response import OrderResponse
from app.schemas.order.order_update_request import OrderUpdateRequest
from app.services.order.order_service import OrderService
from app.services.order.quote_service import QuoteService

_STAFF_READ_BITS = [ORDER_CREATE, ORDER_PROCESS, PAYMENT_MAN, MENU_MANAGE, REPORT_VIEW]


@router(prefix="/api/v1/orders")
class OrderController:
    """Order lifecycle, quote locking, cancellation, tracking, and KDS endpoints."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
        inventory_client: InventoryClient = Depends(get_inventory_client),
        payment_client: PaymentClient = Depends(get_payment_client),
        promotion_client: PromotionClient = Depends(get_promotion_client),
    ) -> None:
        """Initialize OrderController with domain services and access guards."""
        self.auth = AuthGuard(auth_client)
        self.access = OrderAccessGuard(self.auth, restaurant_client)
        self.quote_service = QuoteService(
            db,
            restaurant_client=restaurant_client,
            inventory_client=inventory_client,
            payment_client=payment_client,
            promotion_client=promotion_client,
        )
        self.order_service = OrderService(
            db,
            restaurant_client=restaurant_client,
            inventory_client=inventory_client,
            payment_client=payment_client,
            promotion_client=promotion_client,
        )

    @post("/quote", response_model=OrderResponse, summary="Finalize Checkout Quote (UC-013)")
    async def finalize_quote(
        self,
        body: OrderQuoteRequest,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> OrderResponse:
        """Lock prices, reserve BOM stock & voucher, and create versioned quote."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        order = self.order_service.get_by_id(body.order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.access.enforce_order_access(order, claims, qr_session)
        request_id = getattr(request.state, "request_id", None)
        return await self.quote_service.finalize_quote(
            body,
            idempotency_key=idempotency_key,
            request_id=str(request_id) if request_id is not None else None,
        )

    @get(
        "/kitchen",
        response_model=list[OrderResponse],
        summary="List KDS Kitchen Queue by Branch and Station (UC-017)",
    )
    async def list_kitchen_orders(
        self,
        request: Request,
        branch_id: str | None = Query(None),
        station: str | None = Query(None),
    ) -> list[OrderResponse]:
        """List CONFIRMED and SERVED orders for kitchen display filtered by station."""
        claims = await self.auth.require_permission(request, ORDER_PROCESS)
        effective_branch = branch_id or claims.branch_id
        if effective_branch is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "BRANCH_ID_REQUIRED", "message": "branch_id query param required"},
            )
        self.auth.enforce_branch_scope(claims, effective_branch)
        return self.order_service.list_kitchen_orders(effective_branch, station=station)

    @get("", response_model=list[OrderResponse], summary="List Orders (UC-016)")
    async def list_orders(
        self,
        request: Request,
        user_id: str | None = Query(None),
        session_id: str | None = Query(None),
        branch_id: str | None = Query(None),
        order_status: OrderStatus | None = Query(None, alias="status"),
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> list[OrderResponse]:
        """List orders scoped to caller QR session, customer self, staff branch, or S2S filter."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=False)
        if qr_session is not None:
            return self.order_service.list_orders(
                session_id=qr_session.id,
                order_status=order_status,
            )
        if claims is not None:
            if has_any_permission(claims.permissions_bitmask, _STAFF_READ_BITS):
                effective_branch = branch_id or claims.branch_id
                if effective_branch is not None:
                    self.auth.enforce_branch_scope(claims, effective_branch)
                return self.order_service.list_orders(
                    user_id=user_id,
                    session_id=session_id,
                    branch_id=effective_branch,
                    order_status=order_status,
                )
            return self.order_service.list_orders(
                user_id=claims.sub,
                session_id=session_id,
                order_status=order_status,
            )
        return self.order_service.list_orders(
            user_id=user_id,
            session_id=session_id,
            branch_id=branch_id,
            order_status=order_status,
        )

    @get("/{order_id}", response_model=OrderResponse, summary="Get Order Detail (UC-016)")
    async def get_order(
        self,
        order_id: str,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> OrderResponse:
        """Retrieve detailed order rounds, items, and active quote snapshot."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=False)
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        if claims is not None or qr_session is not None:
            self.access.enforce_order_access(order, claims, qr_session)
        return self.order_service.get_detail(order_id)

    @post(
        "/{order_id}/requote",
        response_model=OrderResponse,
        summary="Edit Unlocked Order and Replace Holds Safely (UC-014)",
    )
    async def requote_order(
        self,
        order_id: str,
        body: OrderRequoteRequest,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> OrderResponse:
        """Reserve replacement holds before releasing old quote holds (UC-014)."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.access.enforce_order_access(order, claims, qr_session)
        request_id = getattr(request.state, "request_id", None)
        return await self.quote_service.requote_order(
            order_id,
            body,
            idempotency_key=idempotency_key,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )

    @patch("/{order_id}", response_model=OrderResponse, summary="Update Unlocked Order (UC-014)")
    async def update_order(
        self,
        order_id: str,
        body: OrderUpdateRequest,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> OrderResponse:
        """Update unlocked order priority or replace items via safe requote."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.access.enforce_order_access(order, claims, qr_session)
        request_id = getattr(request.state, "request_id", None)
        return await self.quote_service.update_unlocked_order(
            order_id,
            body,
            idempotency_key=idempotency_key,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )

    @post(
        "/{order_id}/lock-payment",
        response_model=OrderResponse,
        summary="Lock Order Quote for Payment Attempt (UC-028)",
    )
    async def lock_for_payment(
        self,
        order_id: str,
        body: OrderPaymentLockRequest | None = None,
    ) -> OrderResponse:
        """Service-to-service transition INVENTORY_RESERVED -> PAYMENT_PENDING."""
        return self.order_service.lock_for_payment(
            order_id,
            quote_version=body.quote_version if body is not None else None,
        )

    @post(
        "/{order_id}/cancel", response_model=OrderResponse, summary="Cancel Unpaid Order (UC-015)"
    )
    async def cancel_order(
        self,
        order_id: str,
        request: Request,
        body: OrderCancelRequest | None = None,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> OrderResponse:
        """Verify no blocking payment, mark CANCELLED, and release unconsumed holds."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.access.enforce_order_access(order, claims, qr_session)
        request_id = getattr(request.state, "request_id", None)
        return await self.order_service.cancel_order(
            order_id,
            reason=body.reason if body is not None else None,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )

    @patch(
        "/{order_id}/lines/{line_index}/ready",
        response_model=OrderResponse,
        summary="Mark KDS Order Line Ready (UC-017)",
    )
    async def mark_line_ready(
        self,
        order_id: str,
        line_index: int,
        request: Request,
        body: OrderLineReadyRequest | None = None,
    ) -> OrderResponse:
        """Toggle line is_ready state on a kitchen order (ORDER_CREATE or ORDER_PROCESS)."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, ORDER_PROCESS])
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.auth.enforce_branch_scope(claims, order.branch_id)
        return self.order_service.mark_line_ready(
            order_id,
            line_index,
            is_ready=body.is_ready if body is not None else True,
        )

    @post(
        "/{order_id}/deliver",
        response_model=OrderResponse,
        summary="Deliver One or All Ready Order Lines (UC-017)",
    )
    async def deliver_lines(
        self,
        order_id: str,
        request: Request,
        body: OrderDeliverRequest | None = None,
    ) -> OrderResponse:
        """Mark one ready line (or all ready lines) DELIVERED without hiding uncooked dishes."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, ORDER_PROCESS])
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.auth.enforce_branch_scope(claims, order.branch_id)
        return self.order_service.deliver_lines(
            order_id,
            line_index=body.line_index if body is not None else None,
        )

    @post("/{order_id}/serve", response_model=OrderResponse, summary="Mark Order SERVED (UC-017)")
    async def serve_order(self, order_id: str, request: Request) -> OrderResponse:
        """Mark kitchen order SERVED and emit OrderReady (ORDER_CREATE or ORDER_PROCESS)."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, ORDER_PROCESS])
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.auth.enforce_branch_scope(claims, order.branch_id)
        return self.order_service.serve_order(order_id)

    @post(
        "/{order_id}/complete",
        response_model=OrderResponse,
        summary="Mark Order COMPLETED (UC-017)",
    )
    async def complete_order(self, order_id: str, request: Request) -> OrderResponse:
        """Mark SERVED order COMPLETED after table delivery (Waiter or Kitchen)."""
        claims = await self.auth.require_any_permission(request, [ORDER_CREATE, ORDER_PROCESS])
        order = self.order_service.get_by_id(order_id)
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ORDER_NOT_FOUND", "message": "Order not found"},
            )
        self.auth.enforce_branch_scope(claims, order.branch_id)
        return self.order_service.complete_order(order_id)
