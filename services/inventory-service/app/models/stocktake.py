"""Stocktake model definition."""

from decimal import Decimal
from typing import TYPE_CHECKING

from app.core.database import Base
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient
    from app.models.stock_adjustment import StockAdjustment
    from app.models.warehouse import Warehouse


class Stocktake(Base, BaseEntity):
    """Stocktake entity for inventory counting."""

    __tablename__ = "stocktakes"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    counted_quantity: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    book_quantity: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    variance: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    warehouse: Mapped["Warehouse"] = relationship("Warehouse", back_populates="stocktakes")
    ingredient: Mapped["Ingredient"] = relationship("Ingredient", back_populates="stocktakes")
    adjustments: Mapped[list["StockAdjustment"]] = relationship(
        "StockAdjustment", back_populates="stocktake", cascade="all, delete-orphan"
    )
