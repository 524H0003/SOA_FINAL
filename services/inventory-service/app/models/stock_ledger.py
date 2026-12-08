"""StockLedger immutable audit trail ORM model matching inventory-service-erd.puml."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.stock_ledger_type import StockLedgerType


class StockLedger(Base, BaseEntity):
    """Immutable movement ledger capturing before/after stock balances and audit actor."""

    __tablename__ = "stock_ledger"

    stock_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("stock.id"),
        nullable=False,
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
    change_type: Mapped[StockLedgerType] = mapped_column(
        SQLEnum(StockLedgerType),
        nullable=False,
        index=True,
    )
    quantity_change: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    balance_before: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    balance_after: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    reference_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    reference_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    actor_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    supplier_sku: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    supplier_item_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
