"""StockReceipt model definition."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class StockReceipt(Base, BaseEntity):
    """Stock receipt entity for recording incoming stock."""

    __tablename__ = "stock_receipts"

    warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False, index=True
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    document_number: Mapped[str] = mapped_column(
        String(50), nullable=False, unique=True, index=True
    )
    supplier_name: Mapped[str] = mapped_column(String(100), nullable=False)
    lot_number: Mapped[str] = mapped_column(String(50), nullable=False)
    quantity_received: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    unit_cost: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    warehouse: Mapped["Warehouse"] = relationship("Warehouse", back_populates="stock_receipts")
    ingredient: Mapped["Ingredient"] = relationship("Ingredient", back_populates="stock_receipts")
