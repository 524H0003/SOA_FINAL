"""Shared EventOutbox ORM model for standalone outbox usage and testing."""

from shared.base_entity import BaseEntity
from shared.outbox.models import SharedBase
from shared.outbox.outbox_mixin import EventOutboxMixin


class EventOutbox(SharedBase, BaseEntity, EventOutboxMixin):
    """Outbox table for reliable transactional event publishing."""

    __tablename__ = "event_outbox"
