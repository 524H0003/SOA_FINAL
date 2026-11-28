"""Shared ProcessedEvent ORM model for standalone consumer deduplication and testing."""

from shared.outbox.models import SharedBase
from shared.outbox.processed_event_mixin import ProcessedEventMixin


class ProcessedEvent(SharedBase, ProcessedEventMixin):
    """Processed events table for idempotent event consumption."""

    __tablename__ = "processed_events"
