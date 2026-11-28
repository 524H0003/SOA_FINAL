"""VoucherUsage SQLAlchemy ORM model matching promotion-service-erd.puml."""

from datetime import UTC, datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class VoucherUsage(BaseEntity, Base):
    """Immutable audit record of a consumed voucher discount (UC-036, UC-037, UC-041)."""

    __tablename__ = "voucher_usages"

    campaign_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("campaigns.id"),
        nullable=False,
        index=True,
    )
    customer_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    order_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    discount_applied: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    used_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
