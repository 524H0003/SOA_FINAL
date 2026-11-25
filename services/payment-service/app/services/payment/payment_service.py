"""Payment service layer."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.models.payment import Payment
from app.models.payment_status import PaymentStatus
from app.schemas.payment.payment_create_request import PaymentCreateRequest
from app.schemas.payment.payment_update_request import PaymentUpdateRequest


class PaymentService:
    """Service for payment operations."""

    def __init__(self, db: Session) -> None:
        """Initialize service with database session."""
        self.db = db

    def create_payment(self, request: PaymentCreateRequest) -> Payment:
        """Create a new payment record."""
        payment = Payment(
            order_id=request.order_id,
            amount=request.amount,
            method=request.method,
            transaction_id=request.transaction_id,
            status=PaymentStatus.PENDING,
        )
        self.db.add(payment)
        self.db.commit()
        self.db.refresh(payment)
        return payment

    def get_payment(self, payment_id: str) -> Payment | None:
        """Get payment by ID."""
        return self.db.query(Payment).filter(Payment.id == payment_id).first()

    def get_payment_by_order(self, order_id: str) -> Payment | None:
        """Get payment by order ID."""
        return self.db.query(Payment).filter(Payment.order_id == order_id).first()

    def get_payment_by_transaction(self, transaction_id: str) -> Payment | None:
        """Get payment by transaction ID."""
        return self.db.query(Payment).filter(Payment.transaction_id == transaction_id).first()

    def list_payments(self, skip: int = 0, limit: int = 100) -> list[Payment]:
        """List all payments with pagination."""
        return self.db.query(Payment).offset(skip).limit(limit).all()

    def update_payment(self, payment_id: str, request: PaymentUpdateRequest) -> Payment | None:
        """Update payment status."""
        payment = self.get_payment(payment_id)
        if payment:
            payment.status = request.status
            if request.transaction_id:
                payment.transaction_id = request.transaction_id
            if request.status == PaymentStatus.COMPLETED:
                payment.paid_at = datetime.now(UTC)
            self.db.commit()
            self.db.refresh(payment)
        return payment

    def delete_payment(self, payment_id: str) -> bool:
        """Delete payment record."""
        payment = self.get_payment(payment_id)
        if payment:
            self.db.delete(payment)
            self.db.commit()
            return True
        return False
