"""OrderAccessGuard resolving dual QR table-session and HttpOnly staff/customer access."""

from fastapi import HTTPException, Request, status
from shared.security.bitmask import (
    MENU_MANAGE,
    ORDER_CREATE,
    ORDER_PROCESS,
    PAYMENT_MAN,
    REPORT_VIEW,
    has_any_permission,
)
from shared.security.user_claims import UserClaims

from app.clients.restaurant_client import RestaurantClient
from app.clients.table_session_summary import TableSessionSummary
from app.core.auth_guard import AuthGuard
from app.models.order import Order

_STAFF_ORDER_BITS = [ORDER_CREATE, ORDER_PROCESS, PAYMENT_MAN, MENU_MANAGE, REPORT_VIEW]


class OrderAccessGuard:
    """Enforces QR session ownership, customer self-ownership, and staff branch scope."""

    def __init__(
        self,
        auth_guard: AuthGuard,
        restaurant_client: RestaurantClient,
    ) -> None:
        """Initialize OrderAccessGuard."""
        self.auth = auth_guard
        self.restaurant_client = restaurant_client

    async def resolve_caller(
        self,
        request: Request,
        qr_token: str | None = None,
        *,
        required: bool = True,
    ) -> tuple[UserClaims | None, TableSessionSummary | None]:
        """Resolve authenticated claims and/or open QR table session."""
        claims = await self.auth.verify_optional(request)
        effective_qr = qr_token or request.headers.get("x-session-token")
        qr_session: TableSessionSummary | None = None
        if effective_qr:
            request_id = getattr(request.state, "request_id", None)
            qr_session = await self.restaurant_client.get_open_session_by_qr(
                effective_qr,
                request_id=str(request_id) if request_id is not None else None,
            )
        if required and claims is None and qr_session is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "code": "AUTH_OR_QR_REQUIRED",
                    "message": "Valid login session or active table QR token required",
                },
            )
        return claims, qr_session

    def enforce_order_access(
        self,
        order: Order,
        claims: UserClaims | None,
        qr_session: TableSessionSummary | None,
    ) -> None:
        """Verify caller owns or is authorized to act on the target order."""
        if qr_session is not None:
            if order.session_id != qr_session.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={
                        "code": "SESSION_SCOPE_FORBIDDEN",
                        "message": "Order does not belong to your active table session",
                    },
                )
            return
        if claims is None:
            return
        if has_any_permission(claims.permissions_bitmask, _STAFF_ORDER_BITS):
            self.auth.enforce_branch_scope(claims, order.branch_id)
            return
        if order.user_id != claims.sub:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "ORDER_FORBIDDEN",
                    "message": "You do not have access to this order",
                },
            )
