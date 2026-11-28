"""PaymentAttempt SQLAlchemy ORM model matching payment-service-erd.puml."""

from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus


class PaymentAttempt(BaseEntity, Base):
    """Idempotent payment attempt tied to locked order quote or session settlement."""

    __tablename__ = "payment_attempts"

    order_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    settlement_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("session_settlements.id"),
        nullable=True,
        index=True,
    )
    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    session_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    user_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    quote_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    tip_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="VND")
    method: Mapped[PaymentMethod] = mapped_column(
        Enum(PaymentMethod, native_enum=False, length=20),
        nullable=False,
    )
    gateway_config_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("payment_gateway_configs.id"),
        nullable=True,
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False, default="sepay")
    reference_code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    idempotency_key: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    status: Mapped[PaymentStatus] = mapped_column(
        Enum(PaymentStatus, native_enum=False, length=20),
        nullable=False,
        default=PaymentStatus.CREATED,
    )
    gateway_ref: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
