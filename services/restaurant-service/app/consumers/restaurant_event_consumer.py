"""Idempotent event consumer for order.events and payment.events (INTEGRATION_SECURITY §3.2)."""

from shared.events.envelope import EventEnvelope
from shared.outbox.consumer import EventConsumer
from sqlalchemy.orm import Session

from app.models.table_session import TableSession
from app.models.table_session_status import TableSessionStatus


class RestaurantEventConsumer(EventConsumer):
    """React to OrderQuoteLocked and Order/Payment lifecycle events without duplicates."""

    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Increment TableSession.round_count when OrderQuoteLocked arrives for an open session."""
        if event.event_type != "OrderQuoteLocked":
            return
        raw_session_id = event.payload.get("session_id")
        if not isinstance(raw_session_id, str) or not raw_session_id:
            return
        table_session = (
            session.query(TableSession)
            .filter(
                TableSession.id == raw_session_id,
                TableSession.status == TableSessionStatus.OPEN,
                TableSession.is_deleted.is_(False),
            )
            .first()
        )
        if table_session is not None:
            table_session.round_count += 1
