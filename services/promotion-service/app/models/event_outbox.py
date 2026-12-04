"""EventOutbox SQLAlchemy ORM model for Promotion Service."""

from app.core.database import Base

from shared.base_entity import BaseEntity
from shared.outbox.outbox_mixin import EventOutboxMixin


class EventOutbox(Base, BaseEntity, EventOutboxMixin):
    """Transactional outbox table for VoucherConsumed and VoucherHoldReleased."""

    __tablename__ = "event_outbox"
