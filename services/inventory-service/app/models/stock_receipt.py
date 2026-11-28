"""StockReceipt header ORM model matching inventory-service-erd.puml (UC-022, UC-043)."""

from datetime import UTC, datetime

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class StockReceipt(Base, BaseEntity):
    """Inbound stock receipt header with unique document_no and optional PO link."""

    __tablename__ = "stock_receipts"

    document_no: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    idempotency_key: Mapped[str | None] = mapped_column(
        String(255),
        unique=True,
        nullable=True,
        index=True,
    )
    purchase_order_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("purchase_orders.id"),
        nullable=True,
        index=True,
    )
    supplier_ref: Mapped[str] = mapped_column(String(255), nullable=False)
    warehouse_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("warehouses.id"),
        nullable=False,
        index=True,
    )
    received_by: Mapped[str] = mapped_column(String(36), nullable=False)
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
