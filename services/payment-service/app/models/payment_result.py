"""PaymentResult SQLAlchemy ORM model matching payment-service-erd.puml."""

from datetime import datetime

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, Boolean, DateTime, Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.payment_status import PaymentStatus


class PaymentResult(BaseEntity, Base):
    """Verified payment confirmation or reconciliation record (UC-031)."""

    __tablename__ = "payment_results"

    attempt_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("payment_attempts.id"),
        unique=True,
        nullable=False,
    )
    status: Mapped[PaymentStatus] = mapped_column(
        Enum(PaymentStatus, native_enum=False, length=20),
        nullable=False,
    )
    gateway_response: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False, default=dict)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_by: Mapped[str] = mapped_column(String(50), nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
