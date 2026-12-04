"""ProcessedEvent SQLAlchemy ORM model for idempotent RabbitMQ event consumption."""

from app.core.database import Base

from shared.outbox.processed_event_mixin import ProcessedEventMixin


class ProcessedEvent(ProcessedEventMixin, Base):
    """Deduplication log for PaymentSucceeded, PaymentFailed, and OrderCancelled."""

    __tablename__ = "processed_events"
