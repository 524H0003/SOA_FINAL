"""Order model definition."""

from __future__ import annotations

import enum
from decimal import Decimal
from typing import TYPE_CHECKING

from app.core.database import Base
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.order_item import OrderItem


class OrderStatus(enum.StrEnum):
    """Order status enumeration."""

    PENDING = "pending"
    CONFIRMED = "confirmed"
    PREPARING = "preparing"
    READY = "ready"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"


class Order(Base, BaseEntity):
    """Order entity."""

    __tablename__ = "orders"

    user_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    restaurant_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    status: Mapped[OrderStatus] = mapped_column(
        SQLEnum(OrderStatus), default=OrderStatus.PENDING, nullable=False
    )
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    delivery_address: Mapped[str | None] = mapped_column(Text, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    items: Mapped[list[OrderItem]] = relationship(
        back_populates="order", cascade="all, delete-orphan"
    )
