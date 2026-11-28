"""SePay QR generation and webhook reconciliation service."""

import hmac
import re
from datetime import UTC, datetime
from urllib.parse import quote
from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.payment import Payment
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus
from app.schemas.payment.sepay_qr_request import SepayQrRequest
from app.schemas.payment.sepay_qr_response import SepayQrResponse
from app.schemas.payment.sepay_webhook_payload import SepayWebhookPayload
from app.schemas.payment.sepay_webhook_result import SepayWebhookResult

SEPAY_REF_PATTERN = re.compile(r"LALC[A-Z0-9]{10}")


class SepayService:
    """Service handling SePay QR generation and webhook verification."""

    def __init__(self, db: Session) -> None:
        """Initialize service with database session."""
        self.db = db

    def create_qr_payment(self, request: SepayQrRequest) -> SepayQrResponse:
        """Create a pending bank transfer payment and return its SePay QR URL."""
        reference_code = f"LALC{uuid4().hex[:10].upper()}"
        payment = Payment(
            order_id=request.order_id,
            amount=request.amount,
            method=PaymentMethod.BANK_TRANSFER,
            status=PaymentStatus.PENDING,
            reference_code=reference_code,
            provider="sepay",
        )
        self.db.add(payment)
        self.db.commit()
        self.db.refresh(payment)

        amount_int = int(request.amount)
        acc = quote(settings.SEPAY_ACCOUNT_NUMBER)
        bank = quote(settings.SEPAY_BANK_CODE)
        des = quote(reference_code)
        qr_url = f"https://qr.sepay.vn/img?acc={acc}&bank={bank}&amount={amount_int}&des={des}"
        return SepayQrResponse(
            payment_id=payment.id,
            order_id=payment.order_id,
            amount=payment.amount,
            reference_code=reference_code,
            qr_url=qr_url,
            bank_code=settings.SEPAY_BANK_CODE,
            account_number=settings.SEPAY_ACCOUNT_NUMBER,
            account_name=settings.SEPAY_ACCOUNT_NAME,
            status=payment.status,
        )

    def verify_webhook_auth(self, authorization: str | None) -> bool:
        """Verify SePay Apikey header when SEPAY_WEBHOOK_API_KEY is configured."""
        expected_key = settings.SEPAY_WEBHOOK_API_KEY.strip()
        if not expected_key:
            return True
        if not authorization:
            return False
        expected_header = f"Apikey {expected_key}"
        return hmac.compare_digest(authorization.strip(), expected_header)

    def extract_reference_code(self, payload: SepayWebhookPayload) -> str | None:
        """Extract SEPAY reference code from code, content, or description."""
        for candidate in (payload.code, payload.content, payload.description):
            if not candidate:
                continue
            match = SEPAY_REF_PATTERN.search(candidate.upper())
            if match:
                return match.group(0)
        return None

    def process_webhook(self, payload: SepayWebhookPayload) -> SepayWebhookResult:
        """Reconcile an incoming SePay bank transfer webhook with a pending payment."""
        if payload.transferType.lower() != "in":
            return SepayWebhookResult(
                success=True,
                status="ignored",
                message="Ignored non-incoming transfer",
            )

        txn_key = f"sepay:{payload.id}"
        existing_txn = self.db.query(Payment).filter(Payment.transaction_id == txn_key).first()
        if existing_txn:
            return SepayWebhookResult(
                success=True,
                payment_id=existing_txn.id,
                status="already_processed",
                message="Webhook already processed",
            )

        ref_code = self.extract_reference_code(payload)
        if not ref_code:
            return SepayWebhookResult(
                success=False,
                status="unmatched",
                message="No SEPAY reference code found in transfer content",
            )

        payment = self.db.query(Payment).filter(Payment.reference_code == ref_code).first()
        if not payment:
            return SepayWebhookResult(
                success=False,
                status="not_found",
                message="No matching payment for reference code",
            )

        if payment.status == PaymentStatus.COMPLETED:
            return SepayWebhookResult(
                success=True,
                payment_id=payment.id,
                status="already_processed",
                message="Payment already completed",
            )

        if payload.transferAmount < payment.amount:
            return SepayWebhookResult(
                success=False,
                payment_id=payment.id,
                status="amount_mismatch",
                message="Transfer amount is less than payment amount",
            )

        payment.status = PaymentStatus.COMPLETED
        payment.transaction_id = txn_key
        payment.paid_at = datetime.now(UTC)
        self.db.commit()
        self.db.refresh(payment)
        return SepayWebhookResult(
            success=True,
            payment_id=payment.id,
            status="completed",
            message="Payment confirmed via SePay webhook",
        )

    def get_payment_status(self, payment_id: str) -> Payment | None:
        """Fetch current payment record by ID."""
        return self.db.query(Payment).filter(Payment.id == payment_id).first()
