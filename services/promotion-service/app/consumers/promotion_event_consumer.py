"""PromotionEventConsumer handling PaymentSucceeded, PaymentFailed, and OrderCancelled."""

from datetime import UTC, datetime

from shared.events.envelope import EventEnvelope
from shared.metrics.context import get_metrics_bundle
from shared.outbox.consumer import EventConsumer
from sqlalchemy.orm import Session

from app.models.event_outbox import EventOutbox
from app.models.voucher_hold import VoucherHold
from app.models.voucher_hold_status import VoucherHoldStatus
from app.models.voucher_usage import VoucherUsage

_CONSUMABLE_STATES = [
    VoucherHoldStatus.AVAILABLE,
    VoucherHoldStatus.HELD,
    VoucherHoldStatus.PAYMENT_PENDING,
    VoucherHoldStatus.RECONCILING,
]


class PromotionEventConsumer(EventConsumer):
    """Consumes payment/order lifecycle events to finalize or release voucher holds (UC-035)."""

    def _consume_for_order(self, order_id: str, session: Session) -> None:
        """Mark active voucher holds CONSUMED, log VoucherUsage, and record outbox."""
        holds = (
            session.query(VoucherHold)
            .filter(
                VoucherHold.order_id == order_id,
                VoucherHold.is_deleted.is_(False),
                VoucherHold.status.in_(_CONSUMABLE_STATES),
            )
            .all()
        )
        now = datetime.now(UTC)
        metrics = get_metrics_bundle()
        for hold in holds:
            hold.status = VoucherHoldStatus.CONSUMED
            hold.consumed_at = now
            session.add(
                VoucherUsage(
                    campaign_id=hold.campaign_id,
                    customer_id=hold.customer_id,
                    order_id=hold.order_id,
                    discount_applied=hold.discount_amount,
                    is_deleted=False,
                    used_at=now,
                )
            )
            session.add(
                EventOutbox(
                    aggregate_type="VoucherHold",
                    aggregate_id=hold.id,
                    event_type="VoucherConsumed",
                    producer="promotion-service",
                    payload={
                        "hold_id": hold.id,
                        "campaign_id": hold.campaign_id,
                        "order_id": hold.order_id,
                        "discount_applied": str(hold.discount_amount),
                    },
                )
            )
            if metrics is not None:
                metrics.record_voucher_consumed(hold.campaign_id)

    def _release_for_order(self, order_id: str, reason: str, session: Session) -> None:
        """Mark unconsumed voucher holds RELEASED and record VoucherHoldReleased outbox."""
        holds = (
            session.query(VoucherHold)
            .filter(
                VoucherHold.order_id == order_id,
                VoucherHold.is_deleted.is_(False),
                VoucherHold.status.in_(_CONSUMABLE_STATES),
            )
            .all()
        )
        now = datetime.now(UTC)
        for hold in holds:
            hold.status = VoucherHoldStatus.RELEASED
            hold.released_at = now
            session.add(
                EventOutbox(
                    aggregate_type="VoucherHold",
                    aggregate_id=hold.id,
                    event_type="VoucherHoldReleased",
                    producer="promotion-service",
                    payload={
                        "hold_id": hold.id,
                        "campaign_id": hold.campaign_id,
                        "order_id": hold.order_id,
                        "reason": reason,
                    },
                )
            )

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Process PaymentSucceeded, PaymentFailed, or OrderCancelled atomically."""
        order_id_raw = event.payload.get("order_id")
        if not isinstance(order_id_raw, str) or not order_id_raw:
            return
        if event.event_type == "PaymentSucceeded":
            self._consume_for_order(order_id_raw, session)
        elif event.event_type in {"PaymentFailed", "OrderCancelled"}:
            self._release_for_order(order_id_raw, event.event_type, session)
