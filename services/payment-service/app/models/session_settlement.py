"""SessionSettlement SQLAlchemy ORM model matching payment-service-erd.puml."""

from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, Boolean, DateTime, Enum, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.payment_status import PaymentStatus


class SessionSettlement(BaseEntity, Base):
    """Consolidated table session settlement separating food_total and tip_amount (UC-045)."""

    __tablename__ = "session_settlements"

    session_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    order_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    food_total: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    tip_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    payable_total: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    close_session: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    idempotency_key: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    status: Mapped[PaymentStatus] = mapped_column(
        Enum(PaymentStatus, native_enum=False, length=20),
        nullable=False,
        default=PaymentStatus.CREATED,
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
