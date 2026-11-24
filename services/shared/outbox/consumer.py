"""Event consumer with deduplication support."""

from abc import ABC, abstractmethod

from shared.events.envelope import EventEnvelope
from shared.outbox.models import ProcessedEvent
from sqlalchemy.orm import Session


class EventConsumer(ABC):
    """Abstract event consumer interface."""

    @abstractmethod
    def handle(self, event: EventEnvelope, session: Session) -> None:
        """Handle an event within a database transaction."""
        ...


class DeduplicatingConsumer:
    """Wraps a consumer with deduplication logic."""

    def __init__(self, consumer: EventConsumer, consumer_name: str) -> None:
        """Initialize the deduplicating consumer."""
        self.consumer = consumer
        self.consumer_name = consumer_name

    def process(self, event: EventEnvelope, session: Session) -> bool:
        """Process an event with deduplication.

        Returns:
            True if event was processed, False if it was a duplicate.
        """
        # Check if already processed
        existing = (
            session.query(ProcessedEvent)
            .filter(
                ProcessedEvent.event_id == str(event.event_id),
                ProcessedEvent.consumer_name == self.consumer_name,
            )
            .first()
        )

        if existing:
            return False  # Duplicate, skip processing

        # Process the event
        self.consumer.handle(event, session)

        # Record as processed
        processed = ProcessedEvent(
            event_id=event.event_id,
            consumer_name=self.consumer_name,
        )
        session.add(processed)
        return True
