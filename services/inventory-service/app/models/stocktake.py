"""Stocktake ORM model matching inventory-service-erd.puml (UC-023)."""

from datetime import UTC, datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.stocktake_status import StocktakeStatus


class Stocktake(Base, BaseEntity):
    """Warehouse stocktake session and end-of-day reconciliation report history."""

    __tablename__ = "stocktakes"

    warehouse_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("warehouses.id"),
        nullable=False,
        index=True,
    )
    counted_by: Mapped[str] = mapped_column(String(36), nullable=False)
    counted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    total_items: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    discrepancy_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    snapshot_json: Mapped[list[dict[str, object]]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )
    counts_json: Mapped[list[dict[str, object]]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )
    pulled_receipts_json: Mapped[list[dict[str, object]]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )
    pulled_exports_json: Mapped[list[dict[str, object]]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )
    shrinkage_value: Mapped[Decimal] = mapped_column(
        Numeric(14, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    shrinkage_alert_threshold: Mapped[Decimal] = mapped_column(
        Numeric(14, 2),
        nullable=False,
        default=Decimal("50000000.00"),
    )
    shrinkage_alert_triggered: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
    )
    status: Mapped[StocktakeStatus] = mapped_column(
        SQLEnum(StocktakeStatus),
        default=StocktakeStatus.OPEN,
        nullable=False,
        index=True,
    )
    closed_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
