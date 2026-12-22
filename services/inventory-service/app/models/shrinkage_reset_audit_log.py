"""ShrinkageResetAuditLog ORM model recording audited shrinkage resets."""

from datetime import UTC, datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ShrinkageResetAuditLog(Base, BaseEntity):
    """Immutable accounting audit trail for resetting stocktake shrinkage to 0."""

    __tablename__ = "shrinkage_reset_audit_logs"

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
    previous_shrinkage_value: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    reset_by: Mapped[str] = mapped_column(String(36), nullable=False)
    reset_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
