"""ProcessedEvent ORM model for idempotent Inventory event consumption."""

from shared.outbox.processed_event_mixin import ProcessedEventMixin

from app.core.database import Base


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication log ensuring Payment/Order events mutate stock holds at most once."""

    __tablename__ = "processed_events"
