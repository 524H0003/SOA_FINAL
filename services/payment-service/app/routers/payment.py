"""Payment router using fastapi-controllers."""

from fastapi import Depends, HTTPException, status
from fastapi_controllers import delete, get, post, put, router
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.payment_status import PaymentStatus
from app.schemas.payment.payment_create_request import PaymentCreateRequest
from app.schemas.payment.payment_response import PaymentResponse
from app.schemas.payment.payment_update_request import PaymentUpdateRequest
from app.services.payment.payment_service import PaymentService


@router(prefix="/api/v1/payments", tags=["Payments"])
class PaymentController:
    """Controller for payment endpoints."""

    def __init__(self, db: Session = Depends(get_db)) -> None:
        """Initialize controller with database session."""
        self.service = PaymentService(db)

    @post("", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
    def create_payment(self, request: PaymentCreateRequest) -> PaymentResponse:
        """Create a new payment."""
        payment = self.service.create_payment(request)
        return PaymentResponse.model_validate(payment)

    @get("", response_model=list[PaymentResponse])
    def list_payments(self, skip: int = 0, limit: int = 100) -> list[PaymentResponse]:
        """List all payments."""
        payments = self.service.list_payments(skip, limit)
        return [PaymentResponse.model_validate(p) for p in payments]

    @get("/{payment_id}", response_model=PaymentResponse)
    def get_payment(self, payment_id: str) -> PaymentResponse:
        """Get payment by ID."""
        payment = self.service.get_payment(payment_id)
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        return PaymentResponse.model_validate(payment)

    @get("/order/{order_id}", response_model=PaymentResponse)
    def get_payment_by_order(self, order_id: str) -> PaymentResponse:
        """Get payment by order ID."""
        payment = self.service.get_payment_by_order(order_id)
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found for this order")
        return PaymentResponse.model_validate(payment)

    @get("/transaction/{transaction_id}", response_model=PaymentResponse)
    def get_payment_by_transaction(self, transaction_id: str) -> PaymentResponse:
        """Get payment by transaction ID."""
        payment = self.service.get_payment_by_transaction(transaction_id)
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        return PaymentResponse.model_validate(payment)

    @put("/{payment_id}", response_model=PaymentResponse)
    def update_payment(self, payment_id: str, request: PaymentUpdateRequest) -> PaymentResponse:
        """Update payment status."""
        payment = self.service.update_payment(payment_id, request)
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        return PaymentResponse.model_validate(payment)

    @put("/{payment_id}/complete", response_model=PaymentResponse)
    def complete_payment(
        self, payment_id: str, transaction_id: str | None = None
    ) -> PaymentResponse:
        """Mark payment as completed."""
        request = PaymentUpdateRequest(
            status=PaymentStatus.COMPLETED,
            transaction_id=transaction_id,
        )
        payment = self.service.update_payment(payment_id, request)
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        return PaymentResponse.model_validate(payment)

    @delete("/{payment_id}", status_code=status.HTTP_204_NO_CONTENT)
    def delete_payment(self, payment_id: str) -> None:
        """Delete payment record."""
        if not self.service.delete_payment(payment_id):
            raise HTTPException(status_code=404, detail="Payment not found")
