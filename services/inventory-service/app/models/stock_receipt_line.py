"""StockReceiptLine ORM model matching inventory-service-erd.puml (UC-021)."""

from datetime import date
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, Date, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class StockReceiptLine(Base, BaseEntity):
    """Received ingredient lot line carrying lot number and expiry date."""

    __tablename__ = "stock_receipt_lines"

    receipt_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("stock_receipts.id"),
        nullable=False,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    lot_no: Mapped[str] = mapped_column(String(50), nullable=False)
    expiry_date: Mapped[date] = mapped_column(Date, nullable=False)
    received_qty: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    supplier_sku: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    supplier_item_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
