"""DeduplicatingConsumer enforcing idempotent event processing per event_id."""

from sqlalchemy.orm import Session

from shared.events.envelope import EventEnvelope
from shared.metrics.registry import get_active_metrics_bundle
from shared.outbox.consumer import EventConsumer
from shared.outbox.processed_event import ProcessedEvent
from shared.outbox.processed_event_mixin import ProcessedEventMixin


class DeduplicatingConsumer:
    """Wraps an EventConsumer with transactional processed_events deduplication."""

    def __init__(
        self,
        consumer: EventConsumer,
        consumer_name: str,
        model: type[ProcessedEventMixin] = ProcessedEvent,
    ) -> None:
        """Initialize the deduplicating consumer."""
        self.consumer = consumer
        self.consumer_name = consumer_name
        self.model = model

    def process(self, event: EventEnvelope, session: Session) -> bool:
        """Process an event once; return False when event_id was already recorded."""
        event_id_str = str(event.event_id)
        existing = (
            session.query(self.model)
            .filter(
                self.model.event_id == event_id_str,
                self.model.consumer_name == self.consumer_name,
            )
            .first()
        )
        if existing is not None:
            metrics = get_active_metrics_bundle()
            if metrics is not None:
                metrics.dedup_duplicates_total.labels(
                    consumer=self.consumer_name,
                    event_type=event.event_type,
                ).inc()
            return False

        self.consumer.handle(event, session)

        processed = self.model()
        processed.event_id = event_id_str
        processed.consumer_name = self.consumer_name
        session.add(processed)
        return True
