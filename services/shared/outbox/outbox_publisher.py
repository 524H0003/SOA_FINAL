"""OutboxPublisher definition."""

from uuid import UUID

from sqlalchemy.orm import Session

from .event_outbox import EventOutbox


class OutboxPublisher:
    """Writes events to the outbox table within the same transaction."""

    def __init__(self, session: Session) -> None:
        """Initialize the outbox publisher."""
        self.session = session

    def add_event(
        self,
        event_type: str,
        aggregate_type: str,
        aggregate_id: UUID,
        payload: dict[str, object],
        producer: str,
        correlation_id: UUID | None = None,
        causation_id: UUID | None = None,
        version: int = 1,
    ) -> EventOutbox:
        """Add an event to the outbox within the current transaction."""
        event = EventOutbox(
            event_type=event_type,
            aggregate_type=aggregate_type,
            aggregate_id=aggregate_id,
            payload=payload,
            producer=producer,
            correlation_id=correlation_id,
            causation_id=causation_id,
        )
        self.session.add(event)
        return event
