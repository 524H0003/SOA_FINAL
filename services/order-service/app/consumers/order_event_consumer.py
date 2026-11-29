"""Idempotent OrderEventConsumer enforcing BR-011 dual-branch CONFIRMED choreography."""

from shared.events.envelope import EventEnvelope
from shared.metrics.registry import get_active_metrics_bundle
from shared.outbox.consumer import EventConsumer
from sqlalchemy.orm import Session

from app.models.event_outbox import EventOutbox
from app.models.order import Order
from app.models.order_status import OrderStatus
from app.models.quote import Quote
from app.models.quote_status import QuoteStatus


class OrderEventConsumer(EventConsumer):
    """Consume PaymentSucceeded, StockConsumed, and PaymentFailed without premature CONFIRMED."""

    @staticmethod
    def _maybe_confirm(order: Order, session: Session) -> None:
        """Transition order to CONFIRMED only when BOTH payment_succeeded AND stock_consumed."""
        confirmable = {OrderStatus.INVENTORY_RESERVED, OrderStatus.PAYMENT_PENDING}
        if order.payment_succeeded and order.stock_consumed and order.status in confirmable:
            order.status = OrderStatus.CONFIRMED
            metrics = get_active_metrics_bundle()
            if metrics is not None:
                metrics.orders_confirmed_total.labels(branch_id=order.branch_id).inc()
            session.add(
                EventOutbox(
                    aggregate_type="Order",
                    aggregate_id=order.id,
                    event_type="OrderConfirmed",
                    producer="order-service",
                    payload={
                        "order_id": order.id,
                        "branch_id": order.branch_id,
                        "session_id": order.session_id,
                    },
                )
            )

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Process PaymentSucceeded, StockConsumed, and PaymentFailed idempotently."""
        if event.event_type not in {"PaymentSucceeded", "StockConsumed", "PaymentFailed"}:
            return
        raw_order_id = event.payload.get("order_id")
        if not isinstance(raw_order_id, str) or not raw_order_id:
            return
        order = (
            session.query(Order)
            .filter(Order.id == raw_order_id, Order.is_deleted.is_(False))
            .first()
        )
        if order is None:
            return

        if event.event_type == "PaymentSucceeded":
            order.payment_succeeded = True
            self._maybe_confirm(order, session)
        elif event.event_type == "StockConsumed":
            order.stock_consumed = True
            self._maybe_confirm(order, session)
        elif event.event_type == "PaymentFailed":
            cancellable = {
                OrderStatus.PENDING,
                OrderStatus.INVENTORY_RESERVED,
                OrderStatus.PAYMENT_PENDING,
            }
            if order.status in cancellable:
                order.status = OrderStatus.CANCELLED
                metrics = get_active_metrics_bundle()
                if metrics is not None:
                    metrics.orders_cancelled_total.labels(reason="payment_failed").inc()
                quotes = (
                    session.query(Quote)
                    .filter(
                        Quote.order_id == order.id,
                        Quote.status.in_([QuoteStatus.ACTIVE, QuoteStatus.LOCKED]),
                    )
                    .all()
                )
                for quote in quotes:
                    quote.status = QuoteStatus.INVALIDATED
                session.add(
                    EventOutbox(
                        aggregate_type="Order",
                        aggregate_id=order.id,
                        event_type="OrderCancelled",
                        producer="order-service",
                        payload={"order_id": order.id, "reason": "payment_failed"},
                    )
                )
