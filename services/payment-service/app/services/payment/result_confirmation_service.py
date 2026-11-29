"""ResultConfirmationService implementing UC-032 confirmation, receipts, tips, and outbox."""

from datetime import UTC, datetime
from uuid import uuid4

from fastapi import HTTPException, status
from shared.metrics.registry import get_active_metrics_bundle
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient
from app.models.event_outbox import EventOutbox
from app.models.payment_attempt import PaymentAttempt
from app.models.payment_result import PaymentResult
from app.models.payment_status import PaymentStatus
from app.models.receipt import Receipt
from app.models.session_settlement import SessionSettlement
from app.models.tip_record import TipRecord
from app.schemas.payment.payment_attempt_response import PaymentAttemptResponse
from app.schemas.payment.payment_result_confirm_request import PaymentResultConfirmRequest
from app.schemas.payment.payment_result_response import PaymentResultResponse
from app.services.payment.payment_helper import PaymentHelper

_ALLOWED_OUTCOMES = {
    PaymentStatus.SUCCEEDED,
    PaymentStatus.FAILED,
    PaymentStatus.RECONCILING,
}
_TERMINAL_STATES = {PaymentStatus.SUCCEEDED, PaymentStatus.FAILED, PaymentStatus.CANCELLED}


class ResultConfirmationService:
    """Commits verified payment results, receipts, tip records, and outbox atomically."""

    def __init__(
        self,
        db: Session,
        *,
        restaurant_client: RestaurantClient | None = None,
    ) -> None:
        """Initialize ResultConfirmationService."""
        self.db = db
        self.restaurant_client = restaurant_client or RestaurantClient()

    def _build_response(
        self,
        result: PaymentResult,
        *,
        already_processed: bool = False,
        session_closed: bool | None = None,
        warning: str | None = None,
    ) -> PaymentResultResponse:
        """Build PaymentResultResponse including receipt_no if issued."""
        receipt = (
            self.db.query(Receipt)
            .filter(Receipt.result_id == result.id, Receipt.is_deleted.is_(False))
            .first()
        )
        return PaymentResultResponse(
            id=result.id,
            attempt_id=result.attempt_id,
            status=result.status,
            paid_at=result.paid_at,
            verified_by=result.verified_by,
            receipt_no=receipt.receipt_no if receipt is not None else None,
            gateway_response=result.gateway_response,
            already_processed=already_processed,
            session_closed=session_closed,
            warning=warning,
        )

    def _record_success_artifacts(
        self,
        attempt: PaymentAttempt,
        result: PaymentResult,
        settlement: SessionSettlement | None,
        now: datetime,
    ) -> None:
        """Create Receipt, optional TipRecord (BR-023), and PaymentSucceeded outbox events."""
        self.db.add(
            Receipt(
                result_id=result.id,
                receipt_no=f"RCP-{now.strftime('%Y%m%d')}-{uuid4().hex[:8].upper()}",
                issued_at=now,
                template_version="v1",
                is_deleted=False,
            )
        )
        if attempt.tip_amount > 0:
            self.db.add(
                TipRecord(
                    settlement_id=attempt.settlement_id,
                    attempt_id=attempt.id,
                    branch_id=attempt.branch_id,
                    amount=attempt.tip_amount,
                    currency=attempt.currency,
                    recorded_at=now,
                    is_deleted=False,
                )
            )
        target_orders = settlement.order_ids if settlement is not None else [attempt.order_id]
        for target_order_id in target_orders:
            self.db.add(
                EventOutbox(
                    aggregate_type="PaymentAttempt",
                    aggregate_id=attempt.id,
                    event_type="PaymentSucceeded",
                    producer="payment-service",
                    payload={
                        "attempt_id": attempt.id,
                        "order_id": target_order_id,
                        "settlement_id": attempt.settlement_id,
                        "provider": attempt.provider,
                        "gateway_config_id": attempt.gateway_config_id,
                        "amount": str(attempt.amount),
                        "tip_amount": str(attempt.tip_amount),
                        "paid_at": now.isoformat(),
                    },
                )
            )

    def _record_non_success_outbox(
        self,
        attempt: PaymentAttempt,
        outcome: PaymentStatus,
        settlement: SessionSettlement | None,
    ) -> None:
        """Emit PaymentFailed or PaymentReconciliationRequired outbox events."""
        event_type = (
            "PaymentFailed" if outcome == PaymentStatus.FAILED else "PaymentReconciliationRequired"
        )
        target_orders = settlement.order_ids if settlement is not None else [attempt.order_id]
        for target_order_id in target_orders:
            self.db.add(
                EventOutbox(
                    aggregate_type="PaymentAttempt",
                    aggregate_id=attempt.id,
                    event_type=event_type,
                    producer="payment-service",
                    payload={
                        "attempt_id": attempt.id,
                        "order_id": target_order_id,
                        "provider": attempt.provider,
                        "gateway_config_id": attempt.gateway_config_id,
                    },
                )
            )

    @staticmethod
    def _validate_evidence(
        attempt: PaymentAttempt,
        data: PaymentResultConfirmRequest,
    ) -> None:
        """Validate outcome status, currency, and received amount before committing."""
        if data.status not in _ALLOWED_OUTCOMES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "INVALID_RESULT_STATUS",
                    "message": "Result status must be SUCCEEDED, FAILED, or RECONCILING",
                },
            )
        if data.currency.upper() != attempt.currency.upper():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "CURRENCY_MISMATCH", "message": "Payment currency mismatch"},
            )
        if (
            data.status == PaymentStatus.SUCCEEDED
            and data.amount_received is not None
            and data.amount_received < attempt.amount
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "code": "AMOUNT_MISMATCH",
                    "message": "Received amount is less than required payment total",
                },
            )

    def _find_duplicate_by_ref(self, gateway_ref: str | None) -> PaymentResult | None:
        """Return previously committed terminal PaymentResult matching gateway_ref."""
        if not gateway_ref:
            return None
        dup = (
            self.db.query(PaymentAttempt)
            .filter(
                PaymentAttempt.gateway_ref == gateway_ref,
                PaymentAttempt.is_deleted.is_(False),
            )
            .first()
        )
        if dup is None or dup.status not in _TERMINAL_STATES:
            return None
        return self.db.query(PaymentResult).filter(PaymentResult.attempt_id == dup.id).first()

    def _upsert_result_and_sync_settlement(
        self,
        attempt: PaymentAttempt,
        existing_result: PaymentResult | None,
        data: PaymentResultConfirmRequest,
        now: datetime,
    ) -> tuple[PaymentResult, SessionSettlement | None]:
        """Persist PaymentResult, update attempt & optional SessionSettlement, and record outbox."""
        paid_at = now if data.status == PaymentStatus.SUCCEEDED else None
        if existing_result is None:
            result = PaymentResult(
                attempt_id=attempt.id,
                status=data.status,
                gateway_response=data.gateway_response,
                paid_at=paid_at,
                verified_by=data.verified_by,
                is_deleted=False,
            )
            self.db.add(result)
            self.db.flush()
        else:
            result = existing_result
            result.status = data.status
            result.gateway_response = data.gateway_response
            result.paid_at = paid_at
            result.verified_by = data.verified_by

        previous_status = attempt.status
        attempt.status = data.status
        metrics = get_active_metrics_bundle()
        if metrics is not None:
            if previous_status in {PaymentStatus.PENDING_CASH, PaymentStatus.PAYMENT_PENDING}:
                metrics.payments_pending_total.labels(status=previous_status.value).dec()
            if data.status == PaymentStatus.SUCCEEDED:
                metrics.payments_succeeded_total.labels(
                    method=attempt.method.value,
                    provider=attempt.provider,
                ).inc()
            elif data.status == PaymentStatus.RECONCILING:
                metrics.payment_reconciliation_required_total.labels(reason="reconciling").inc()
        if data.gateway_ref:
            attempt.gateway_ref = data.gateway_ref
        if data.status in _TERMINAL_STATES:
            attempt.completed_at = now

        settlement = (
            self.db.query(SessionSettlement)
            .filter(SessionSettlement.id == attempt.settlement_id)
            .first()
            if attempt.settlement_id
            else None
        )
        if settlement is not None:
            settlement.status = data.status
            if data.status in _TERMINAL_STATES:
                settlement.completed_at = now

        if data.status == PaymentStatus.SUCCEEDED:
            self._record_success_artifacts(attempt, result, settlement, now)
        else:
            self._record_non_success_outbox(attempt, data.status, settlement)
        return result, settlement

    async def confirm_result(
        self,
        data: PaymentResultConfirmRequest,
        *,
        cookies: dict[str, str] | None = None,
        request_id: str | None = None,
    ) -> PaymentResultResponse:
        """Lock attempt, deduplicate, commit result/receipt/tip/outbox, and close session."""
        dup_result = self._find_duplicate_by_ref(data.gateway_ref)
        if dup_result is not None:
            return self._build_response(dup_result, already_processed=True)

        attempt = (
            self.db.query(PaymentAttempt)
            .filter(PaymentAttempt.id == data.attempt_id, PaymentAttempt.is_deleted.is_(False))
            .with_for_update()
            .first()
        )
        if attempt is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "ATTEMPT_NOT_FOUND", "message": "Payment attempt not found"},
            )
        existing_result = (
            self.db.query(PaymentResult).filter(PaymentResult.attempt_id == attempt.id).first()
        )
        if attempt.status in _TERMINAL_STATES and existing_result is not None:
            return self._build_response(existing_result, already_processed=True)

        self._validate_evidence(attempt, data)
        now = datetime.now(UTC)
        result, settlement = self._upsert_result_and_sync_settlement(
            attempt,
            existing_result,
            data,
            now,
        )
        self.db.commit()
        self.db.refresh(result)

        session_closed: bool | None = None
        warning: str | None = None
        if (
            data.status == PaymentStatus.SUCCEEDED
            and settlement is not None
            and settlement.close_session
        ):
            session_closed, warning = await self.restaurant_client.close_session(
                settlement.session_id,
                cookies=cookies,
                request_id=request_id,
            )
        return self._build_response(
            result,
            already_processed=False,
            session_closed=session_closed,
            warning=warning,
        )

    def list_reconciliation_history(
        self,
        *,
        branch_id: str | None = None,
    ) -> list[PaymentAttemptResponse]:
        """Return payment attempts in RECONCILING or PAYMENT_PENDING status (UC-032 AF 1a)."""
        query = self.db.query(PaymentAttempt).filter(
            PaymentAttempt.is_deleted.is_(False),
            PaymentAttempt.status.in_([PaymentStatus.RECONCILING, PaymentStatus.PAYMENT_PENDING]),
        )
        if branch_id:
            query = query.filter(PaymentAttempt.branch_id == branch_id)
        rows = query.order_by(PaymentAttempt.created_at.desc()).all()
        return [PaymentHelper.serialize_attempt(a) for a in rows]
