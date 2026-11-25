"""InventoryLedger model definition."""

from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient
    from app.models.warehouse import Warehouse


class InventoryLedger(Base, BaseEntity):
    """Inventory ledger entity for audit trail of all stock movements."""

    __tablename__ = "inventory_ledger"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    movement_type: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    reference_type: Mapped[str] = mapped_column(String(20), nullable=False)
    reference_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    quantity_change: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    quantity_before: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    quantity_after: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    warehouse: Mapped[Warehouse] = relationship(back_populates="ledger_entries")
    ingredient: Mapped[Ingredient] = relationship(back_populates="ledger_entries")
