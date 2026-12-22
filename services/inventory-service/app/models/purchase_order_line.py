"""PurchaseOrderLine ORM model matching inventory-service-erd.puml (UC-042)."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PurchaseOrderLine(Base, BaseEntity):
    """Line item belonging to a purchase order with ordered and received quantities."""

    __tablename__ = "purchase_order_lines"

    purchase_order_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("purchase_orders.id"),
        nullable=False,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    ordered_qty: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    received_qty: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    unit_cost: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    supplier_sku: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    supplier_item_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
