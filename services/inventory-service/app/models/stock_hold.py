"""StockHold ORM model matching inventory-service-erd.puml (UC-026, UC-027)."""

from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Numeric, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.hold_status import HoldStatus


class StockHold(Base, BaseEntity):
    """Atomic ingredient reservation line linked to an order checkout hold group."""

    __tablename__ = "stock_holds"

    hold_group_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    idempotency_key: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    payload_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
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
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    hold_type: Mapped[str] = mapped_column(String(20), nullable=False, default="CHECKOUT")
    reference_type: Mapped[str] = mapped_column(String(50), nullable=False, default="ORDER")
    reference_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    quote_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[HoldStatus] = mapped_column(
        SQLEnum(HoldStatus),
        default=HoldStatus.RESERVED,
        nullable=False,
        index=True,
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, index=True
    )
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
