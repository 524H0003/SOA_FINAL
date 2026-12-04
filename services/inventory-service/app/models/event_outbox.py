"""EventOutbox ORM model owned by Inventory Service."""

from app.core.database import Base

from shared.base_entity import BaseEntity
from shared.outbox.outbox_mixin import EventOutboxMixin


class EventOutbox(Base, BaseEntity, EventOutboxMixin):
    """Transactional outbox publishing StockReserved/StockConsumed/StockHoldReleased/Reconciled."""

    __tablename__ = "event_outbox"
