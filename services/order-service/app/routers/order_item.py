"""OrderItemController implementing UC-012 cart item add, update, and remove."""

from fastapi import Depends, Header, Request, status
from fastapi_controllers import delete, patch, post, router
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ORDER_CREATE, has_permission
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.core.order_access import OrderAccessGuard
from app.schemas.order.order_response import OrderResponse
from app.schemas.order_item.order_item_create_request import OrderItemCreateRequest
from app.schemas.order_item.order_item_update_request import OrderItemUpdateRequest
from app.services.order_item.order_item_service import OrderItemService


@router(prefix="/api/v1/orders/items")
class OrderItemController:
    """Cart line item mutation endpoints for QR customers and waiters (UC-012)."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
    ) -> None:
        """Initialize OrderItemController."""
        self.service = OrderItemService(db, restaurant_client=restaurant_client)
        self.access = OrderAccessGuard(AuthGuard(auth_client), restaurant_client)

    @post(
        "",
        response_model=OrderResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Add Dish Line to Order Round (UC-012)",
    )
    async def add_item(
        self,
        body: OrderItemCreateRequest,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> OrderResponse:
        """Add a menu item to a PENDING dining order round."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        if claims is not None and qr_session is None and body.branch_id:
            if has_permission(claims.permissions_bitmask, ORDER_CREATE):
                AuthGuard.enforce_branch_scope(claims, body.branch_id)
        request_id = getattr(request.state, "request_id", None)
        return await self.service.add_item(
            body,
            user_id=claims.sub if claims is not None else None,
            qr_session=qr_session,
            request_id=str(request_id) if request_id is not None else None,
        )

    @patch(
        "/{item_id}",
        response_model=OrderResponse,
        summary="Update Cart Line Quantity, Modifier, or Note (UC-012)",
    )
    async def update_item(
        self,
        item_id: str,
        body: OrderItemUpdateRequest,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> OrderResponse:
        """Update item quantity (0 deletes), modifier, or kitchen note on an unlocked order."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        _, order = self.service.get_item_and_order(item_id)
        self.access.enforce_order_access(order, claims, qr_session)
        request_id = getattr(request.state, "request_id", None)
        return await self.service.update_item(
            item_id,
            body,
            request_id=str(request_id) if request_id is not None else None,
        )

    @delete(
        "/{item_id}",
        response_model=OrderResponse,
        summary="Remove Dish Line from Unlocked Order (UC-012)",
    )
    async def remove_item(
        self,
        item_id: str,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> OrderResponse:
        """Soft-delete an item from a PENDING order and recalculate subtotal."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        _, order = self.service.get_item_and_order(item_id)
        self.access.enforce_order_access(order, claims, qr_session)
        return self.service.remove_item(item_id)
