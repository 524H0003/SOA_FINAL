"""ProcessedEvent ORM model for idempotent Order Service event consumption."""

from app.core.database import Base

from shared.outbox.processed_event_mixin import ProcessedEventMixin


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication log ensuring Payment and Inventory events mutate orders at most once."""

    __tablename__ = "processed_events"
