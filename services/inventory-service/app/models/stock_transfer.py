"""StockTransfer model representing a transfer between MAIN and KITCHEN warehouses."""

from datetime import UTC, datetime
from typing import TYPE_CHECKING
from uuid import uuid4

from shared.base_entity import BaseEntity
from sqlalchemy import DateTime, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.stock_transfer_status import StockTransferStatus

if TYPE_CHECKING:
    from app.models.stock_transfer_line import StockTransferLine
    from app.models.warehouse import Warehouse


class StockTransfer(Base, BaseEntity):
    """Stock transfer document between MAIN (source) and KITCHEN (destination) warehouses."""

    __tablename__ = "stock_transfers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    document_no: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    source_warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False
    )
    dest_warehouse_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("warehouses.id"), nullable=False
    )
    status: Mapped[StockTransferStatus] = mapped_column(
        Enum(StockTransferStatus, native_enum=False),
        default=StockTransferStatus.DRAFT,
        nullable=False,
    )
    requested_by: Mapped[str] = mapped_column(String(36), nullable=False)
    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(UTC), nullable=False
    )
    shipped_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    shipped_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    received_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    received_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_deleted: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Relationships
    source_warehouse: Mapped["Warehouse"] = relationship(
        "Warehouse", foreign_keys=[source_warehouse_id], lazy="selectin"
    )
    dest_warehouse: Mapped["Warehouse"] = relationship(
        "Warehouse", foreign_keys=[dest_warehouse_id], lazy="selectin"
    )
    lines: Mapped[list["StockTransferLine"]] = relationship(
        "StockTransferLine", back_populates="transfer", lazy="selectin"
    )
