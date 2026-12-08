"""PaymentAccessGuard resolving dual QR X-Session-Token and cookie RBAC callers."""

from fastapi import HTTPException, Request, status
from shared.security.bitmask import ORDER_CREATE, PAYMENT_MAN, REPORT_VIEW, has_any_permission
from shared.security.user_claims import UserClaims

from app.clients.restaurant_client import RestaurantClient
from app.clients.table_session_summary import TableSessionSummary
from app.core.auth_guard import AuthGuard

_STAFF_PAYMENT_BITS = [PAYMENT_MAN, ORDER_CREATE, REPORT_VIEW]


class PaymentAccessGuard:
    """Resolves diner QR sessions vs staff/customer cookies and enforces scope isolation."""

    def __init__(self, auth: AuthGuard, restaurant_client: RestaurantClient) -> None:
        """Initialize PaymentAccessGuard."""
        self.auth = auth
        self.restaurant_client = restaurant_client

    async def resolve_caller(
        self,
        request: Request,
        qr_token: str | None,
        *,
        required: bool = True,
    ) -> tuple[UserClaims | None, TableSessionSummary | None]:
        """Resolve optional cookie UserClaims and/or X-Session-Token QR session."""
        claims = await self.auth.get_optional_claims(request)
        qr_session: TableSessionSummary | None = None
        if qr_token:
            request_id = getattr(request.state, "request_id", None)
            qr_session = await self.restaurant_client.resolve_qr_token(
                qr_token,
                request_id=str(request_id) if request_id is not None else None,
            )
            if qr_session is None and claims is None:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail={"code": "INVALID_QR_SESSION", "message": "Invalid or closed table QR"},
                )
        if required and claims is None and qr_session is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"code": "UNAUTHORIZED", "message": "Login cookie or table QR required"},
            )
        return claims, qr_session

    def enforce_scope(
        self,
        *,
        branch_id: str,
        session_id: str | None,
        user_id: str | None,
        claims: UserClaims | None,
        qr_session: TableSessionSummary | None,
    ) -> None:
        """Verify caller owns the QR session/order or holds staff permission in branch."""
        if claims is not None and has_any_permission(
            claims.permissions_bitmask,
            _STAFF_PAYMENT_BITS,
        ):
            self.auth.enforce_branch_scope(claims, branch_id)
            return
        if qr_session is not None and session_id == qr_session.id:
            return
        if claims is not None and user_id is not None and user_id == claims.sub:
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "FORBIDDEN", "message": "Access denied for this payment resource"},
        )
