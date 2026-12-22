"""Stock ORM model matching inventory-service-erd.puml (UC-018, UC-025, UC-026)."""

from datetime import date
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import (
    Boolean,
    Date,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Stock(Base, BaseEntity):
    """Physical and reserved stock balance per (warehouse_id, ingredient_id) with version lock."""

    __tablename__ = "stock"
    __table_args__ = (
        UniqueConstraint("warehouse_id", "ingredient_id", name="uq_stock_warehouse_ingredient"),
    )

    warehouse_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("warehouses.id"),
        nullable=False,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    quantity_on_hand: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    reserved_quantity: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    primary_expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
