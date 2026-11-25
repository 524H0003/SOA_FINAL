"""StockIssue model definition."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class StockIssue(Base, BaseEntity):
    """Stock issue entity for recording outgoing stock."""

    __tablename__ = "stock_issues"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    reference_type: Mapped[str] = mapped_column(String(20), nullable=False)
    reference_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    quantity_issued: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    warehouse: Mapped["Warehouse"] = relationship("Warehouse", back_populates="stock_issues")
    ingredient: Mapped["Ingredient"] = relationship("Ingredient", back_populates="stock_issues")
