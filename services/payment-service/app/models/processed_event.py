"""ProcessedEvent SQLAlchemy ORM model for idempotent RabbitMQ event consumption."""

from shared.outbox.processed_event_mixin import ProcessedEventMixin

from app.core.database import Base


class ProcessedEvent(ProcessedEventMixin, Base):
    """Deduplication log for events consumed by Payment Service."""

    __tablename__ = "processed_events"
