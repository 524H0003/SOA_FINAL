"""Service-owned ProcessedEvent table registered on User Auth Service metadata."""

from __future__ import annotations

from app.core.database import Base

from shared.outbox.processed_event_mixin import ProcessedEventMixin


class ProcessedEvent(Base, ProcessedEventMixin):
    """Deduplication table for User Auth Service event consumers."""

    __tablename__ = "processed_events"
