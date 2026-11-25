"""StockAdjustment model definition."""

from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from app.core.database import Base
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient
    from app.models.stocktake import Stocktake
    from app.models.warehouse import Warehouse


class StockAdjustment(Base, BaseEntity):
    """Stock adjustment entity for correcting inventory discrepancies."""

    __tablename__ = "stock_adjustments"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    stocktake_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("stocktakes.id"), nullable=True, index=True
    )
    quantity_before: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    quantity_after: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    adjustment_quantity: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    reason: Mapped[str] = mapped_column(String(100), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    warehouse: Mapped["Warehouse"] = relationship(
        "Warehouse", back_populates="stock_adjustments"
    )
    ingredient: Mapped["Ingredient"] = relationship(
        "Ingredient", back_populates="stock_adjustments"
    )
    stocktake: Mapped[Optional["Stocktake"]] = relationship(
        "Stocktake", back_populates="adjustments"
    )
