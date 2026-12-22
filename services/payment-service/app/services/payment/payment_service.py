"""PaymentService implementing UC-028 attempt creation and UC-030 cash confirmation."""

from uuid import uuid4

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.clients.inventory_client import InventoryClient
from app.clients.order_client import OrderClient
from app.clients.promotion_client import PromotionClient
from app.clients.restaurant_client import RestaurantClient
from app.models.event_outbox import EventOutbox
from app.models.payment_attempt import PaymentAttempt
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus
from app.schemas.payment.cash_payment_request import CashPaymentRequest
from app.schemas.payment.payment_attempt_create_request import PaymentAttemptCreateRequest
from app.schemas.payment.payment_attempt_response import PaymentAttemptResponse
from app.schemas.payment.payment_result_confirm_request import PaymentResultConfirmRequest
from app.schemas.payment.payment_result_response import PaymentResultResponse
from app.services.payment.payment_helper import PaymentHelper
from app.services.payment.result_confirmation_service import ResultConfirmationService


class PaymentService:
    """Orchestrates single-order payment attempts (UC-028) and cash collection (UC-030)."""

    def __init__(
        self,
        db: Session,
        *,
        order_client: OrderClient | None = None,
        restaurant_client: RestaurantClient | None = None,
        inventory_client: InventoryClient | None = None,
        promotion_client: PromotionClient | None = None,
    ) -> None:
        """Initialize PaymentService with DB session and peer REST clients."""
        self.db = db
        self.order_client = order_client or OrderClient()
        self.restaurant_client = restaurant_client or RestaurantClient()
        self.inventory_client = inventory_client or InventoryClient()
        self.promotion_client = promotion_client or PromotionClient()
        self.results = ResultConfirmationService(db, restaurant_client=self.restaurant_client)

    def get_attempt_model(self, attempt_id: str) -> PaymentAttempt | None:
        """Load a non-deleted PaymentAttempt by ID."""
        return (
            self.db.query(PaymentAttempt)
            .filter(PaymentAttempt.id == attempt_id, PaymentAttempt.is_deleted.is_(False))
            .first()
        )

    async def create_attempt(
        self,
        data: PaymentAttemptCreateRequest,
        *,
        idempotency_key: str | None = None,
        cookies: dict[str, str] | None = None,
        qr_token: str | None = None,
        request_id: str | None = None,
    ) -> tuple[PaymentAttemptResponse, bool]:
        """Verify quote, protect holds, lock order, and create idempotent attempt (UC-028)."""
        idem_key = idempotency_key or f"att-{uuid4().hex}"
        existing = (
            self.db.query(PaymentAttempt)
            .filter(
                PaymentAttempt.idempotency_key == idem_key,
                PaymentAttempt.is_deleted.is_(False),
            )
            .first()
        )
        if existing is not None:
            return PaymentHelper.serialize_attempt(existing), False

        order = await self.order_client.get_order(
            data.order_id,
            cookies=cookies,
            qr_token=qr_token,
            request_id=request_id,
        )
        if order.status not in {"INVENTORY_RESERVED", "PAYMENT_PENDING"}:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "ORDER_NOT_PAYABLE",
                    "message": f"Order in status {order.status} must be quoted before payment",
                },
            )
        already_paid = (
            self.db.query(PaymentAttempt)
            .filter(
                PaymentAttempt.order_id == order.id,
                PaymentAttempt.status == PaymentStatus.SUCCEEDED,
                PaymentAttempt.is_deleted.is_(False),
            )
            .first()
        )
        if already_paid is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "ORDER_ALREADY_PAID",
                    "message": "Đơn hàng này đã được thanh toán.",
                },
            )
        await PaymentHelper.protect_order_holds(
            order,
            self.inventory_client,
            self.promotion_client,
            request_id=request_id,
        )
        await self.order_client.lock_for_payment(
            order.id,
            quote_version=order.quote_version or None,
            request_id=request_id,
        )

        config = PaymentHelper.select_gateway_config(self.db, data.method, data.provider)
        tip = PaymentHelper.quantize(data.tip_amount)
        payable = PaymentHelper.quantize(order.total_amount + tip)
        initial_status = (
            PaymentStatus.PENDING_CASH
            if data.method == PaymentMethod.CASH
            else PaymentStatus.PENDING
        )
        attempt = PaymentAttempt(
            order_id=order.id,
            branch_id=order.branch_id,
            session_id=order.session_id,
            user_id=order.user_id,
            quote_version=order.quote_version or 1,
            amount=payable,
            tip_amount=tip,
            currency=config.supported_currency,
            method=data.method,
            gateway_config_id=config.id,
            provider=config.provider,
            reference_code=PaymentHelper.generate_reference_code(),
            idempotency_key=idem_key,
            status=initial_status,
            is_deleted=False,
        )
        self.db.add(attempt)
        self.db.commit()
        self.db.refresh(attempt)
        return PaymentHelper.serialize_attempt(attempt), True

    def resolve_cash_attempt(self, data: CashPaymentRequest) -> PaymentAttempt | None:
        """Locate target PaymentAttempt by attempt_id or pending cash order_id."""
        if data.attempt_id:
            return self.get_attempt_model(data.attempt_id)
        if data.order_id:
            return (
                self.db.query(PaymentAttempt)
                .filter(
                    PaymentAttempt.order_id == data.order_id,
                    PaymentAttempt.status == PaymentStatus.PENDING_CASH,
                    PaymentAttempt.is_deleted.is_(False),
                )
                .order_by(PaymentAttempt.created_at.desc())
                .first()
            )
        return None

    async def confirm_cash_payment(
        self,
        data: CashPaymentRequest,
        *,
        staff_id: str,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> PaymentResultResponse:
        """Confirm counter cash receipt and trigger UC-031 confirmation (UC-030)."""
        attempt = self.resolve_cash_attempt(data)
        if attempt is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "CASH_ATTEMPT_NOT_FOUND", "message": "Cash attempt not found"},
            )
        if attempt.status != PaymentStatus.PENDING_CASH:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "INVALID_CASH_STATE",
                    "message": f"Attempt in status {attempt.status} is not awaiting cash",
                },
            )
        if data.cash_received < attempt.amount:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "INSUFFICIENT_CASH",
                    "message": "Cash received is less than locked payable total",
                },
            )
        attempt.status = PaymentStatus.PAYMENT_PENDING
        self.db.add(
            EventOutbox(
                aggregate_type="PaymentAttempt",
                aggregate_id=attempt.id,
                event_type="PaymentEvidenceReceived",
                producer="payment-service",
                payload={
                    "attempt_id": attempt.id,
                    "method": "CASH",
                    "cash_received": str(data.cash_received),
                    "confirmed_by": staff_id,
                },
            )
        )
        self.db.commit()
        return await self.results.confirm_result(
            PaymentResultConfirmRequest(
                attempt_id=attempt.id,
                status=PaymentStatus.SUCCEEDED,
                gateway_ref=f"cash:{attempt.id}",
                amount_received=data.cash_received,
                currency=attempt.currency,
                verified_by=f"cashier:{staff_id}",
                gateway_response={
                    "cash_received": str(data.cash_received),
                    "change_given": str(
                        PaymentHelper.quantize(data.cash_received - attempt.amount)
                    ),
                },
            ),
            cookies=cookies,
            request_id=request_id,
        )
