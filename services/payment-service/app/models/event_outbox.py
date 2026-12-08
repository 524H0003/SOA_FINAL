"""EventOutbox SQLAlchemy ORM model for Payment Service."""

from shared.base_entity import BaseEntity
from shared.outbox.outbox_mixin import EventOutboxMixin

from app.core.database import Base


class EventOutbox(Base, BaseEntity, EventOutboxMixin):
    """Transactional outbox table for PaymentSucceeded, PaymentFailed, and Evidence events."""

    __tablename__ = "event_outbox"
