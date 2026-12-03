"""Service-owned EventOutbox table registered on User Auth Service metadata."""

from __future__ import annotations

from shared.base_entity import BaseEntity
from shared.outbox.outbox_mixin import EventOutboxMixin

from app.core.database import Base


class EventOutbox(Base, BaseEntity, EventOutboxMixin):
    """Outbox table for User Auth Service transactional events."""

    __tablename__ = "event_outbox"
