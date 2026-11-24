"""Order model definition."""

from sqlalchemy import Column, String, Text, Numeric, Enum as SQLEnum
from app.core.database import Base
from shared.base_entity import BaseEntity
import enum


class OrderStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    PREPARING = "preparing"
    READY = "ready"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"

class Order(Base, BaseEntity):
    """Order entity."""

    __tablename__ = "orders"

    user_id = Column(String(36), nullable=False, index=True)
    restaurant_id = Column(String(36), nullable=False, index=True)
    status = Column(SQLEnum(OrderStatus), default=OrderStatus.PENDING, nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    delivery_address = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)