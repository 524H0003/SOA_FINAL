"""Hold model definition."""

from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class HoldStatus(str):
    """Hold status enumeration."""
    ACTIVE = "active"
    PAYMENT_PENDING = "payment_pending"
    CONSUMED = "consumed"
    RELEASED = "released"
    EXPIRED = "expired"


class Hold(Base, BaseEntity):
    """Hold entity for reserving ingredients during checkout."""

    __tablename__ = "holds"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    order_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    quantity_held: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default=HoldStatus.ACTIVE)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    warehouse: Mapped["Warehouse"] = relationship("Warehouse", back_populates="holds")
    ingredient: Mapped["Ingredient"] = relationship("Ingredient", back_populates="holds")
