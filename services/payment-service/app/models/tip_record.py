"""TipRecord SQLAlchemy ORM model matching payment-service-erd.puml (BR-023)."""

from datetime import UTC, datetime
from decimal import Decimal

from app.core.database import Base
from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class TipRecord(BaseEntity, Base):
    """Separated Tip Pool ledger entry strictly isolated from food revenue (UC-044, BR-023)."""

    __tablename__ = "tip_records"

    settlement_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("session_settlements.id"),
        nullable=True,
        index=True,
    )
    attempt_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("payment_attempts.id"),
        unique=True,
        nullable=False,
    )
    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="VND")
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
