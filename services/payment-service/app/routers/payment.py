"""PaymentController implementing UC-028..UC-031 attempt, online, webhook, cash, and results."""

from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.order_client import OrderClient, get_order_client
from app.clients.promotion_client import PromotionClient, get_promotion_client
from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core.auth_guard import AuthGuard, get_user_auth_client
from app.core.database import get_db
from app.core.payment_access import PaymentAccessGuard
from app.models.payment_method import PaymentMethod
from app.schemas.payment.cash_payment_request import CashPaymentRequest
from app.schemas.payment.online_payment_request import OnlinePaymentRequest
from app.schemas.payment.payment_attempt_create_request import PaymentAttemptCreateRequest
from app.schemas.payment.payment_attempt_response import PaymentAttemptResponse
from app.schemas.payment.payment_result_confirm_request import PaymentResultConfirmRequest
from app.schemas.payment.payment_result_response import PaymentResultResponse
from app.schemas.payment.sepay_qr_response import SepayQrResponse
from app.schemas.payment.sepay_webhook_payload import SepayWebhookPayload
from app.schemas.payment.sepay_webhook_result import SepayWebhookResult
from app.services.payment.payment_service import PaymentService
from app.services.payment.result_confirmation_service import ResultConfirmationService
from app.services.payment.sepay_service import SepayService
from fastapi import Depends, Header, HTTPException, Query, Request, Response, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import PAYMENT_MAN, REPORT_VIEW


@router(prefix="/api/v1/payments")
class PaymentController:
    """Core payment collection, SePay webhook, cash receipt, and result confirmation endpoints."""

    def __init__(
        self,
        db: Session = Depends(get_db),
        auth_client: UserAuthClient = Depends(get_user_auth_client),
        order_client: OrderClient = Depends(get_order_client),
        restaurant_client: RestaurantClient = Depends(get_restaurant_client),
        inventory_client: InventoryClient = Depends(get_inventory_client),
        promotion_client: PromotionClient = Depends(get_promotion_client),
    ) -> None:
        """Initialize PaymentController with domain services and guards."""
        self.auth = AuthGuard(auth_client)
        self.access = PaymentAccessGuard(self.auth, restaurant_client)
        self.order_client = order_client
        self.service = PaymentService(
            db,
            order_client=order_client,
            restaurant_client=restaurant_client,
            inventory_client=inventory_client,
            promotion_client=promotion_client,
        )
        self.sepay = SepayService(db, restaurant_client=restaurant_client)
        self.results = ResultConfirmationService(db, restaurant_client=restaurant_client)

    @post(
        "/attempts",
        response_model=PaymentAttemptResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Create Idempotent Payment Attempt (UC-028)",
    )
    async def create_attempt(
        self,
        body: PaymentAttemptCreateRequest,
        request: Request,
        response: Response,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> PaymentAttemptResponse:
        """Lock order quote, protect holds, and create an idempotent payment attempt."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        request_id = getattr(request.state, "request_id", None)
        req_id_str = str(request_id) if request_id is not None else None
        order = await self.order_client.get_order(
            body.order_id,
            cookies=dict(request.cookies) or None,
            qr_token=qr_token,
            request_id=req_id_str,
        )
        self.access.enforce_scope(
            branch_id=order.branch_id,
            session_id=order.session_id,
            user_id=order.user_id,
            claims=claims,
            qr_session=qr_session,
        )
        attempt, created = await self.service.create_attempt(
            body,
            idempotency_key=idempotency_key,
            cookies=dict(request.cookies) or None,
            qr_token=qr_token,
            request_id=req_id_str,
        )
        if not created:
            response.status_code = status.HTTP_200_OK
        return attempt

    @post(
        "/online",
        response_model=SepayQrResponse,
        status_code=status.HTTP_201_CREATED,
        summary="Initiate Online VietQR Payment via SePay (UC-029)",
    )
    async def initiate_online_payment(
        self,
        body: OnlinePaymentRequest,
        request: Request,
        qr_token: str | None = Header(default=None, alias="X-Session-Token"),
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> SepayQrResponse:
        """Generate SePay VietQR instructions from server-side locked quote amount."""
        claims, qr_session = await self.access.resolve_caller(request, qr_token, required=True)
        request_id = getattr(request.state, "request_id", None)
        req_id_str = str(request_id) if request_id is not None else None

        if body.attempt_id:
            attempt_model = self.service.get_attempt_model(body.attempt_id)
            if attempt_model is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail={"code": "ATTEMPT_NOT_FOUND", "message": "Payment attempt not found"},
                )
            self.access.enforce_scope(
                branch_id=attempt_model.branch_id,
                session_id=attempt_model.session_id,
                user_id=attempt_model.user_id,
                claims=claims,
                qr_session=qr_session,
            )
            return self.sepay.build_qr_response(attempt_model)

        if not body.order_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "ORDER_OR_ATTEMPT_REQUIRED",
                    "message": "Provide order_id or attempt_id",
                },
            )
        order = await self.order_client.get_order(
            body.order_id,
            cookies=dict(request.cookies) or None,
            request_id=req_id_str,
        )
        self.access.enforce_scope(
            branch_id=order.branch_id,
            session_id=order.session_id,
            user_id=order.user_id,
            claims=claims,
            qr_session=qr_session,
        )
        attempt_dto, _ = await self.service.create_attempt(
            PaymentAttemptCreateRequest(
                order_id=body.order_id,
                method=PaymentMethod.ONLINE_SEPAY,
                tip_amount=body.tip_amount,
                provider=body.provider,
            ),
            idempotency_key=idempotency_key,
            cookies=dict(request.cookies) or None,
            request_id=req_id_str,
        )
        model = self.service.get_attempt_model(attempt_dto.id)
        if model is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ATTEMPT_NOT_FOUND", "message": "Payment attempt not found"},
            )
        return self.sepay.build_qr_response(model)

    @post(
        "/webhooks/sepay",
        response_model=SepayWebhookResult,
        summary="Receive Fail-Closed SePay Bank Transfer Webhook (UC-029)",
    )
    async def handle_sepay_webhook(
        self,
        payload: SepayWebhookPayload,
        request: Request,
        authorization: str | None = Header(default=None),
    ) -> SepayWebhookResult:
        """Verify Authorization: Apikey fail-closed, validate accountNumber, and confirm."""
        if not self.sepay.verify_webhook_auth(authorization):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={
                    "code": "INVALID_WEBHOOK_AUTH",
                    "message": "Invalid or unconfigured SePay webhook Apikey",
                },
            )
        request_id = getattr(request.state, "request_id", None)
        return await self.sepay.process_webhook(
            payload,
            request_id=str(request_id) if request_id is not None else None,
        )

    @post(
        "/sepay/webhook",
        response_model=SepayWebhookResult,
        summary="Receive Fail-Closed SePay Bank Transfer Webhook Alias (UC-029)",
    )
    async def handle_sepay_webhook_alias(
        self,
        payload: SepayWebhookPayload,
        request: Request,
        authorization: str | None = Header(default=None),
    ) -> SepayWebhookResult:
        """Alias route for SePay dashboards configured with /api/v1/payments/sepay/webhook."""
        return await self.handle_sepay_webhook(payload, request, authorization)

    @post(
        "/cash",
        response_model=PaymentResultResponse,
        summary="Confirm Counter Cash Payment (UC-030)",
    )
    async def confirm_cash_payment(
        self,
        body: CashPaymentRequest,
        request: Request,
    ) -> PaymentResultResponse:
        """Confirm cash receipt (PAYMENT_MAN + branch scope) and issue receipt + outbox."""
        claims = await self.auth.require_permission(request, PAYMENT_MAN)
        target = self.service.resolve_cash_attempt(body)
        if target is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CASH_ATTEMPT_NOT_FOUND", "message": "Cash attempt not found"},
            )
        self.auth.enforce_branch_scope(claims, target.branch_id)
        request_id = getattr(request.state, "request_id", None)
        return await self.service.confirm_cash_payment(
            body,
            staff_id=claims.sub,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )

    @post(
        "/results",
        response_model=PaymentResultResponse,
        summary="Confirm Final Payment Result or Reconciliation (UC-031)",
    )
    async def confirm_result(
        self,
        body: PaymentResultConfirmRequest,
        request: Request,
    ) -> PaymentResultResponse:
        """Finalize attempt as SUCCEEDED, FAILED, or RECONCILING with row lock & outbox."""
        claims = await self.auth.require_permission(request, PAYMENT_MAN)
        attempt = self.service.get_attempt_model(body.attempt_id)
        if attempt is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ATTEMPT_NOT_FOUND", "message": "Payment attempt not found"},
            )
        self.auth.enforce_branch_scope(claims, attempt.branch_id)
        request_id = getattr(request.state, "request_id", None)
        return await self.results.confirm_result(
            body,
            cookies=dict(request.cookies) or None,
            request_id=str(request_id) if request_id is not None else None,
        )

    @get(
        "/reconciliation-history",
        response_model=list[PaymentAttemptResponse],
        summary="List Pending and Reconciling Payments (UC-031 AF 1a)",
    )
    async def reconciliation_history(
        self,
        request: Request,
        branch_id: str | None = Query(default=None),
    ) -> list[PaymentAttemptResponse]:
        """List payment attempts requiring reconciliation within caller branch scope."""
        claims = await self.auth.require_any_permission(request, [PAYMENT_MAN, REPORT_VIEW])
        effective_branch = branch_id or claims.branch_id
        if effective_branch is not None:
            self.auth.enforce_branch_scope(claims, effective_branch)
        return self.results.list_reconciliation_history(branch_id=effective_branch)
