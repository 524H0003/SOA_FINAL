"""Service-owned ProcessedEvent table registered on Restaurant Service metadata."""

from __future__ import annotations

from app.core.database import Base

from shared.outbox.processed_event_mixin import ProcessedEventMixin


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication table for Restaurant Service RabbitMQ consumers."""

    __tablename__ = "processed_events"
