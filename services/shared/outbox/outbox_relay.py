"""Outbox relay worker publishing pending outbox rows with retry bounds and DLQ."""

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.orm import Session

from shared.events.envelope import EventEnvelope
from shared.metrics.registry import get_active_metrics_bundle
from shared.outbox.event_outbox import EventOutbox
from shared.outbox.outbox_mixin import EventOutboxMixin
from shared.outbox.publisher import EventPublisher


class OutboxRelay:
    """Relays unpublished EventOutbox rows to an EventPublisher with bounded retries."""

    def __init__(
        self,
        publisher: EventPublisher,
        *,
        model: type[EventOutboxMixin] = EventOutbox,
        max_retries: int = 5,
    ) -> None:
        """Initialize the relay with publisher, ORM model, and retry limit."""
        self.publisher = publisher
        self.model = model
        self.max_retries = max_retries

    def relay_pending(self, session: Session, *, batch_size: int = 50) -> tuple[int, int]:
        """Publish a batch of pending outbox records.

        Returns:
            Tuple of (published_count, failed_count).
        """
        pending_rows = (
            session.query(self.model)
            .filter(
                self.model.published_at.is_(None),
                self.model.retry_count < self.max_retries,
            )
            .limit(batch_size)
            .all()
        )
        published = 0
        failed = 0
        for row in pending_rows:
            envelope = EventEnvelope(
                event_id=UUID(row.event_id),
                event_type=row.event_type,
                version=row.version,
                correlation_id=UUID(row.correlation_id) if row.correlation_id else None,
                causation_id=UUID(row.causation_id) if row.causation_id else None,
                producer=row.producer,
                payload=row.payload,
            )
            metrics = get_active_metrics_bundle()
            try:
                self.publisher.publish(envelope)
                row.published_at = datetime.now(UTC)
                row.last_error = None
                published += 1
                if metrics is not None:
                    metrics.outbox_pending_total.labels(
                        service=row.producer, event_type=row.event_type
                    ).dec()
            except Exception as exc:
                row.retry_count += 1
                row.last_error = str(exc)
                failed += 1
                if metrics is not None:
                    metrics.outbox_retry_total.labels(
                        service=row.producer, event_type=row.event_type
                    ).inc()
                    if row.retry_count >= self.max_retries:
                        metrics.dlq_messages_total.labels(
                            service=row.producer,
                            event_type=row.event_type,
                            reason="max_retries_exceeded",
                        ).inc()
        session.commit()
        return published, failed
