"""StockAdjustment ORM model matching inventory-service-erd.puml (UC-024)."""

from decimal import Decimal

from app.core.database import Base
from sqlalchemy import Boolean, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class StockAdjustment(Base, BaseEntity):
    """Approved stocktake variance adjustment audited with approver and reason."""

    __tablename__ = "stock_adjustments"

    stocktake_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("stocktakes.id"),
        nullable=True,
        index=True,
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
    counted_quantity: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    difference: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    approval_ref: Mapped[str] = mapped_column(String(100), nullable=False)
    approved_by: Mapped[str] = mapped_column(String(36), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
