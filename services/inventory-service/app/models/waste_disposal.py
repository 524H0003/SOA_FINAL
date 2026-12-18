"""WasteDisposal ORM model matching inventory-service-erd.puml (UC-039)."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class WasteDisposal(Base, BaseEntity):
    """Manager waste/loss disposal voucher coupled 1:1 with a StockLedger debit entry."""

    __tablename__ = "waste_disposals"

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
    ledger_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("stock_ledger.id"),
        unique=True,
        nullable=False,
        index=True,
    )
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    unit_cost: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    loss_value: Mapped[Decimal] = mapped_column(
        Numeric(14, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    reason_category: Mapped[str] = mapped_column(String(100), nullable=False)
    reason_detail: Mapped[str | None] = mapped_column(Text, nullable=True)
    disposed_by: Mapped[str] = mapped_column(String(36), nullable=False)
