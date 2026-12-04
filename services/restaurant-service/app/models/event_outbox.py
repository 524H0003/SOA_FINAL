"""Service-owned EventOutbox table registered on Restaurant Service metadata."""

from __future__ import annotations

from app.core.database import Base

from shared.base_entity import BaseEntity
from shared.outbox.outbox_mixin import EventOutboxMixin


class EventOutbox(Base, BaseEntity, EventOutboxMixin):
    """Outbox table for Restaurant Service transactional events."""

    __tablename__ = "event_outbox"
