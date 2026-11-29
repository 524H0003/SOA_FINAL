"""SepayService implementing UC-030 fail-closed SePay webhook and VietQR generation."""

import hmac
import re

from fastapi import HTTPException, status
from shared.metrics.registry import get_active_metrics_bundle
from sqlalchemy.orm import Session

from app.clients.restaurant_client import RestaurantClient
from app.core.config import settings
from app.models.event_outbox import EventOutbox
from app.models.payment_attempt import PaymentAttempt
from app.models.payment_status import PaymentStatus
from app.schemas.payment.payment_result_confirm_request import PaymentResultConfirmRequest
from app.schemas.payment.sepay_qr_response import SepayQrResponse
from app.schemas.payment.sepay_webhook_payload import SepayWebhookPayload
from app.schemas.payment.sepay_webhook_result import SepayWebhookResult
from app.services.payment.payment_helper import PaymentHelper
from app.services.payment.result_confirmation_service import ResultConfirmationService

SEPAY_REF_PATTERN = re.compile(r"LALC[A-Z0-9]{10}")


class SepayService:
    """Handles SePay VietQR instructions and fail-closed Apikey webhook verification."""

    def __init__(
        self,
        db: Session,
        *,
        restaurant_client: RestaurantClient | None = None,
    ) -> None:
        """Initialize SepayService with DB session and ResultConfirmationService."""
        self.db = db
        self.results = ResultConfirmationService(db, restaurant_client=restaurant_client)

    @staticmethod
    def verify_webhook_auth(authorization: str | None) -> bool:
        """Verify Authorization: Apikey <key> strictly fail-closed (UC-030 Exception 4a)."""
        expected_key = settings.SEPAY_WEBHOOK_API_KEY.strip()
        if not expected_key or not authorization:
            return False
        expected_header = f"Apikey {expected_key}"
        return hmac.compare_digest(authorization.strip(), expected_header)

    @staticmethod
    def extract_reference_code(payload: SepayWebhookPayload) -> str | None:
        """Extract LALC reference code from code, content, referenceCode, or description."""
        for candidate in (
            payload.code,
            payload.content,
            payload.referenceCode,
            payload.description,
        ):
            if not candidate:
                continue
            match = SEPAY_REF_PATTERN.search(candidate.upper())
            if match:
                return match.group(0)
        return None

    @staticmethod
    def build_qr_response(attempt: PaymentAttempt) -> SepayQrResponse:
        """Build SepayQrResponse from an online PaymentAttempt."""
        return SepayQrResponse(
            attempt_id=attempt.id,
            order_id=attempt.order_id,
            amount=attempt.amount,
            tip_amount=attempt.tip_amount,
            currency=attempt.currency,
            reference_code=attempt.reference_code,
            qr_url=PaymentHelper.build_sepay_qr_url(attempt.reference_code, attempt.amount),
            bank_code=settings.SEPAY_BANK_CODE,
            account_number=settings.SEPAY_ACCOUNT_NUMBER,
            account_name=settings.SEPAY_ACCOUNT_NAME,
            status=attempt.status,
        )

    async def process_webhook(
        self,
        payload: SepayWebhookPayload,
        *,
        request_id: str | None = None,
    ) -> SepayWebhookResult:
        """Validate accountNumber, deduplicate, record PaymentEvidenceReceived, and confirm."""
        expected_acc = settings.SEPAY_ACCOUNT_NUMBER.strip()
        if expected_acc and payload.accountNumber.strip() != expected_acc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "ACCOUNT_NUMBER_MISMATCH",
                    "message": "Webhook destination accountNumber does not match configured bank",
                },
            )
        if payload.transferType.lower() != "in":
            return SepayWebhookResult(
                success=True,
                status="ignored",
                message="Ignored non-incoming transfer",
            )

        txn_key = f"sepay:{payload.id}"
        existing_txn = (
            self.db.query(PaymentAttempt)
            .filter(PaymentAttempt.gateway_ref == txn_key, PaymentAttempt.is_deleted.is_(False))
            .first()
        )
        if existing_txn is not None:
            return SepayWebhookResult(
                success=True,
                attempt_id=existing_txn.id,
                status="already_processed",
                message="Webhook already processed",
            )

        ref_code = self.extract_reference_code(payload)
        if not ref_code:
            return SepayWebhookResult(
                success=False,
                status="unmatched",
                message="No LALC reference code found in transfer content",
            )

        attempt = (
            self.db.query(PaymentAttempt)
            .filter(
                PaymentAttempt.reference_code == ref_code,
                PaymentAttempt.is_deleted.is_(False),
            )
            .first()
        )
        if attempt is None:
            return SepayWebhookResult(
                success=False,
                status="not_found",
                message="No matching payment attempt for reference code",
            )
        if attempt.status == PaymentStatus.SUCCEEDED:
            return SepayWebhookResult(
                success=True,
                attempt_id=attempt.id,
                status="already_processed",
                message="Payment already succeeded",
            )
        if payload.transferAmount < attempt.amount:
            return SepayWebhookResult(
                success=False,
                attempt_id=attempt.id,
                status="amount_mismatch",
                message="Transfer amount is less than locked quote payable total",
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
                    "gateway": payload.gateway,
                    "gateway_ref": txn_key,
                    "amount": str(payload.transferAmount),
                },
            )
        )
        self.db.commit()
        metrics = get_active_metrics_bundle()
        if metrics is not None:
            metrics.payments_pending_total.labels(status=PaymentStatus.PAYMENT_PENDING.value).inc()

        confirmed = await self.results.confirm_result(
            PaymentResultConfirmRequest(
                attempt_id=attempt.id,
                status=PaymentStatus.SUCCEEDED,
                gateway_ref=txn_key,
                amount_received=payload.transferAmount,
                currency=attempt.currency,
                verified_by="sepay_webhook",
                gateway_response={
                    "sepay_id": payload.id,
                    "gateway": payload.gateway,
                    "transaction_date": payload.transactionDate,
                    "transfer_amount": str(payload.transferAmount),
                },
            ),
            request_id=request_id,
        )
        return SepayWebhookResult(
            success=True,
            attempt_id=attempt.id,
            status="succeeded",
            message="Payment verified and confirmed via SePay webhook",
            session_closed=confirmed.session_closed,
            warning=confirmed.warning,
        )
