"""PaymentEventConsumer handling OrderConfirmed, OrderCancelled, and StockConsumed events."""

from shared.events.envelope import EventEnvelope
from shared.outbox.consumer import EventConsumer
from sqlalchemy.orm import Session

from app.models.payment_attempt import PaymentAttempt
from app.models.payment_status import PaymentStatus


class PaymentEventConsumer(EventConsumer):
    """Consume order and stock events for payment reconciliation."""

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Process OrderConfirmed, OrderCancelled, and StockConsumed idempotently."""
        if event.event_type not in {"OrderConfirmed", "OrderCancelled", "StockConsumed"}:
            return

        raw_order_id = event.payload.get("order_id")
        if not isinstance(raw_order_id, str) or not raw_order_id:
            return

        attempt = (
            session.query(PaymentAttempt)
            .filter(PaymentAttempt.order_id == raw_order_id, PaymentAttempt.is_deleted.is_(False))
            .first()
        )
        if attempt is None:
            return

        if event.event_type == "OrderCancelled":
            if attempt.status in {PaymentStatus.PENDING_CASH, PaymentStatus.PAYMENT_PENDING}:
                attempt.status = PaymentStatus.CANCELLED
        elif event.event_type == "OrderConfirmed":
            # Order confirmed without payment - may need reconciliation
            if attempt.status == PaymentStatus.PENDING_CASH:
                attempt.status = PaymentStatus.RECONCILING
        elif event.event_type == "StockConsumed":
            # Stock consumed without payment - may need reconciliation
            if attempt.status == PaymentStatus.PAYMENT_PENDING:
                attempt.status = PaymentStatus.RECONCILING
