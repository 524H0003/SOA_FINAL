"""ProcessedEvent ORM model for idempotent Order Service event consumption."""

from shared.outbox.processed_event_mixin import ProcessedEventMixin

from app.core.database import Base


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication log ensuring Payment and Inventory events mutate orders at most once."""

    __tablename__ = "processed_events"
