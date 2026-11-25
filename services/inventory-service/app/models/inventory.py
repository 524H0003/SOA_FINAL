"""Inventory model definition."""

from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient
    from app.models.warehouse import Warehouse


class Inventory(Base, BaseEntity):
    """Inventory entity."""

    __tablename__ = "inventories"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    reserved_quantity: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    unit: Mapped[str] = mapped_column(String(20), nullable=False, default="kg")
    min_threshold: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=10)
    max_threshold: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=1000)

    warehouse: Mapped[Warehouse] = relationship(back_populates="inventories")
    ingredient: Mapped[Ingredient] = relationship(back_populates="inventories")
