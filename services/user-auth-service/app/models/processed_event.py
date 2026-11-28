"""Service-owned ProcessedEvent table registered on User Auth Service metadata."""

from __future__ import annotations

from shared.outbox.processed_event_mixin import ProcessedEventMixin

from app.core.database import Base


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication table for User Auth Service event consumers."""

    __tablename__ = "processed_events"
