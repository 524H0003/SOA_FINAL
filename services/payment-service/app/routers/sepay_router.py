"""SePay router using fastapi-controllers."""

from fastapi import Depends, Header, HTTPException, status
from fastapi_controllers import get, post, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.payment.payment_response import PaymentResponse
from app.schemas.payment.sepay_qr_request import SepayQrRequest
from app.schemas.payment.sepay_qr_response import SepayQrResponse
from app.schemas.payment.sepay_webhook_payload import SepayWebhookPayload
from app.schemas.payment.sepay_webhook_result import SepayWebhookResult
from app.services.payment.sepay_service import SepayService


@router(prefix="/api/v1/payments/sepay", tags=["SePay"])
class SepayController:
    """Controller for SePay QR generation and webhook callbacks."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize controller with database session."""
        self.service = SepayService(db)

    @post("/qr", response_model=SepayQrResponse, status_code=status.HTTP_201_CREATED)
    def create_sepay_qr(self, request: SepayQrRequest) -> SepayQrResponse:
        """Create a pending payment and return SePay VietQR details."""
        return self.service.create_qr_payment(request)

    @post("/webhook", response_model=SepayWebhookResult, status_code=status.HTTP_200_OK)
    def handle_sepay_webhook(
        self,
        payload: SepayWebhookPayload,
        authorization: str | None = Header(default=None),
    ) -> SepayWebhookResult:
        """Handle incoming bank transfer webhook from SePay."""
        if not self.service.verify_webhook_auth(authorization):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid SePay webhook API key",
            )
        return self.service.process_webhook(payload)

    @get("/{payment_id}/status", response_model=PaymentResponse)
    def get_sepay_payment_status(self, payment_id: str) -> PaymentResponse:
        """Poll payment status for a SePay QR transaction."""
        payment = self.service.get_payment_status(payment_id)
        if not payment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Payment not found",
            )
        return PaymentResponse.model_validate(payment)
