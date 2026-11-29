"""OutboxPublisher writing domain events within the caller's DB transaction."""

from uuid import UUID

from sqlalchemy.orm import Session

from shared.metrics.registry import get_active_metrics_bundle
from shared.outbox.event_outbox import EventOutbox
from shared.outbox.outbox_mixin import EventOutboxMixin


class OutboxPublisher:
    """Writes outbox records in the same transaction as business state changes."""

    def __init__(
        self,
        session: Session,
        model: type[EventOutboxMixin] = EventOutbox,
    ) -> None:
        """Initialize the outbox publisher for a specific EventOutbox model."""
        self.session = session
        self.model = model

    def add_event(
        self,
        event_type: str,
        aggregate_type: str,
        aggregate_id: UUID | str,
        payload: dict[str, object],
        producer: str,
        correlation_id: UUID | str | None = None,
        causation_id: UUID | str | None = None,
        version: int = 1,
    ) -> EventOutboxMixin:
        """Stage an event record in the active SQLAlchemy session."""
        event = self.model()
        event.event_type = event_type
        event.aggregate_type = aggregate_type
        event.aggregate_id = str(aggregate_id)
        event.payload = payload
        event.producer = producer
        event.version = version
        event.correlation_id = str(correlation_id) if correlation_id is not None else None
        event.causation_id = str(causation_id) if causation_id is not None else None
        self.session.add(event)
        metrics = get_active_metrics_bundle()
        if metrics is not None:
            metrics.outbox_pending_total.labels(service=producer, event_type=event_type).inc()
        return event
