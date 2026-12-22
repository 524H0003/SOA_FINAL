"""Service-owned ProcessedEvent table registered on Restaurant Service metadata."""

from __future__ import annotations

from shared.outbox.processed_event_mixin import ProcessedEventMixin

from app.core.database import Base


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication table for Restaurant Service RabbitMQ consumers."""

    __tablename__ = "processed_events"
