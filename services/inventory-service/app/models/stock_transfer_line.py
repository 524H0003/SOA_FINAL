"""StockTransferLine model representing individual ingredient lines in a stock transfer."""

from datetime import date
from decimal import Decimal
from typing import TYPE_CHECKING
from uuid import uuid4

from shared.base_entity import BaseEntity
from sqlalchemy import Date, Enum, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.stock_transfer_status import StockTransferStatus

if TYPE_CHECKING:
    from app.models.stock_transfer import StockTransfer


class StockTransferLine(Base, BaseEntity):
    """Individual ingredient line within a stock transfer with lot-level tracking."""

    __tablename__ = "stock_transfer_lines"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    transfer_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("stock_transfers.id"), nullable=False
    )
    ingredient_id: Mapped[str] = mapped_column(String(36), nullable=False)
    lot_no: Mapped[str] = mapped_column(String(50), nullable=False)
    expiry_date: Mapped[date] = mapped_column(Date, nullable=False)
    requested_qty: Mapped[Decimal] = mapped_column(Numeric(18, 4), nullable=False)
    shipped_qty: Mapped[Decimal] = mapped_column(
        Numeric(18, 4), default=Decimal("0"), nullable=False
    )
    received_qty: Mapped[Decimal] = mapped_column(
        Numeric(18, 4), default=Decimal("0"), nullable=False
    )
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    status: Mapped[StockTransferStatus] = mapped_column(
        Enum(StockTransferStatus, native_enum=False),
        default=StockTransferStatus.DRAFT,
        nullable=False,
    )
    is_deleted: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Relationships
    transfer: Mapped["StockTransfer"] = relationship(
        "StockTransfer", back_populates="lines", lazy="selectin"
    )
