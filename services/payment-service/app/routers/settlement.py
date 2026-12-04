"""SettlementController implementing UC-044 settlement/tips and UC-032 queries/receipts."""

from datetime import date

from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.order_client import OrderClient, get_order_client
from app.clients.promotion_client import PromotionClient, get_promotion_client
from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.core.payment_access import PaymentAccessGuard
from app.models.payment_status import PaymentStatus
from app.schemas.payment.gateway_config_create_request import GatewayConfigCreateRequest
from app.schemas.payment.gateway_config_response import GatewayConfigResponse
from app.schemas.payment.payment_attempt_response import PaymentAttemptResponse
from app.schemas.payment.receipt_response import ReceiptResponse
from app.schemas.payment.session_settlement_request import SessionSettlementRequest
from app.schemas.payment.session_settlement_response import SessionSettlementResponse
from app.schemas.payment.tip_pool_response import TipPoolResponse
from app.services.payment.payment_service import PaymentService
from app.services.payment.settlement_query_service import SettlementQueryService
from fastapi import Depends, Header, HTTPException, Query, Request, Response, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ORDER_CREATE, PAYMENT_MAN, REPORT_VIEW, has_any_permission

_STAFF_READ_BITS = [PAYMENT_MAN, ORDER_CREATE, REPORT_VIEW]


@router(prefix="/api/v1/payments")
class SettlementController:
    """Session settlement (UC-044), Tip Pool, transaction queries/receipts (UC-032), gateways."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        order_client: OrderClient = Depends(get_order_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
        inventory_client: InventoryClient = Depends(get_inventory_client),
        promotion_client: PromotionClient = Depends(get_promotion_client),
    ) -> None:
        """Initialize SettlementController."""
        self.auth = AuthGuard(auth_client)
        self.access = PaymentAccessGuard(self.auth, restaurant_client)
        self.payment_service = PaymentService(
            db,
            order_client=order_client,
            restaurant_client=restaurant_client,
            inventory_client=inventory_client,
            promotion_client=promotion_client,
        )
        self.service = SettlementQueryService(
            db,
            order_client=order_client,
            inventory_client=inventory_client,
            promotion_client=promotion_client,
        )

    @post(
        "/session-settlement",
        response_model=SessionSettlementResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Consolidated Table Session Settlement & Tip (UC-044)",
    )
    async def create_session_settlement(
        self,
        body: SessionSettlementRequest,
        request: Request,
        response: Response,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> SessionSettlementResponse:
        """Settle all unpaid orders of a table session with separated tip_amount (BR-023)."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        if qr_session is not None and qr_session.id != body.session_id and claims is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"code": "FORBIDDEN", "message": "QR token does not match session_id"},
            )
        if claims is not None and not has_any_permission(
            claims.permissions_bitmask,
            [PAYMENT_MAN, ORDER_CREATE],
        ):
            if qr_session is None or qr_session.id != body.session_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail={"code": "FORBIDDEN", "message": "PAYMENT_MAN or valid QR required"},
                )
        request_id = getattr(request.state, "request_id", None)
        settlement, created = await self.service.create_session_settlement(
            body,
            idempotency_key=idempotency_key,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )
        if not created:
            response.status_code = status.HTTP_200_OK
        return settlement

    @get(
        "/tips",
        response_model=TipPoolResponse,
        summary="Query Separated Tip Pool Ledger (UC-044, UC-040)",
    )
    async def list_tips(
        self,
        request: Request,
        branch_id: str | None = Query(default=None),
        from_date: date | None = Query(default=None, alias="from"),
        to_date: date | None = Query(default=None, alias="to"),
    ) -> TipPoolResponse:
        """List separated tip_records for Tip Pool distribution & UC-040 reporting."""
        claims = await self.auth.require_any_permission(request, [PAYMENT_MAN, REPORT_VIEW])
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return self.service.list_tips(
            branch_id=effective_branch,
            from_date=from_date,
            to_date=to_date,
        )

    @get(
        "/transactions",
        response_model=list[PaymentAttemptResponse],
        summary="Query Payment Transactions (UC-032)",
    )
    async def list_transactions(
        self,
        request: Request,
        order_id: str | None = Query(default=None),
        branch_id: str | None = Query(default=None),
        session_id: str | None = Query(default=None),
        tx_status: PaymentStatus | None = Query(default=None, alias="status"),
        from_date: date | None = Query(default=None, alias="from"),
        to_date: date | None = Query(default=None, alias="to"),
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> list[PaymentAttemptResponse]:
        """Query payment attempts scoped by QR session, customer, staff branch, or S2S order_id."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=False)
        if qr_session is not None:
            return self.service.list_transactions(
                order_id=order_id,
                session_id=qr_session.id,
                tx_status=tx_status,
                from_date=from_date,
                to_date=to_date,
            )
        if claims is not None:
            if has_any_permission(claims.permissions_bitmask, _STAFF_READ_BITS):
                effective_branch = branch_id or claims.branch_id
                if effective_branch is not None:
                    self.auth.enforce_branch_scope(claims, effective_branch)
                return self.service.list_transactions(
                    order_id=order_id,
                    branch_id=effective_branch,
                    session_id=session_id,
                    tx_status=tx_status,
                    from_date=from_date,
                    to_date=to_date,
                )
            return self.service.list_transactions(
                order_id=order_id,
                user_id=claims.sub,
                tx_status=tx_status,
                from_date=from_date,
                to_date=to_date,
            )
        if order_id is not None:
            return self.service.list_transactions(order_id=order_id, tx_status=tx_status)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"code": "UNAUTHORIZED", "message": "Authentication or table QR required"},
        )

    @get(
        "/transactions/{attempt_id}/receipt",
        response_model=ReceiptResponse,
        summary="Get Payment Receipt (UC-032)",
    )
    async def get_receipt(
        self,
        attempt_id: str,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
    ) -> ReceiptResponse:
        """Retrieve issued receipt for a SUCCEEDED payment within authorized scope."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        attempt = self.payment_service.get_attempt_model(attempt_id)
        if attempt is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ATTEMPT_NOT_FOUND", "message": "Payment attempt not found"},
            )
        self.access.enforce_scope(
            branch_id=attempt.branch_id,
            session_id=attempt.session_id,
            user_id=attempt.user_id,
            claims=claims,
            qr_session=qr_session,
        )
        return self.service.get_receipt(attempt_id)

    @get(
        "/gateways",
        response_model=list[GatewayConfigResponse],
        summary="List Payment Gateway Configs",
    )
    async def list_gateways(self, request: Request) -> list[GatewayConfigResponse]:
        """List active payment gateway configurations (PAYMENT_MAN)."""
        await self.auth.require_permission(request, PAYMENT_MAN)
        return [GatewayConfigResponse.model_validate(g) for g in self.service.list_gateways()]

    @post(
        "/gateways",
        response_model=GatewayConfigResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Register Payment Gateway Config",
    )
    async def create_gateway(
        self,
        body: GatewayConfigCreateRequest,
        request: Request,
    ) -> GatewayConfigResponse:
        """Create a payment gateway routing configuration (PAYMENT_MAN)."""
        await self.auth.require_permission(request, PAYMENT_MAN)
        return GatewayConfigResponse.model_validate(self.service.create_gateway(body))
