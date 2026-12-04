"""VoucherHold SQLAlchemy ORM model matching promotion-service-erd.puml."""

from datetime import datetime
from decimal import Decimal

from app.core.database import Base
from app.models.voucher_hold_status import VoucherHoldStatus
from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class VoucherHold(BaseEntity, Base):
    """Atomic voucher quota reservation linked to an order quote version (UC-035)."""

    __tablename__ = "voucher_holds"

    campaign_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("campaigns.id"),
        nullable=False,
        index=True,
    )
    order_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    quote_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    hold_type: Mapped[str] = mapped_column(String(20), nullable=False, default="VOUCHER")
    status: Mapped[VoucherHoldStatus] = mapped_column(
        Enum(VoucherHoldStatus, native_enum=False, length=20),
        nullable=False,
        default=VoucherHoldStatus.AVAILABLE,
    )
    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    customer_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    idempotency_key: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    consumed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    released_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
