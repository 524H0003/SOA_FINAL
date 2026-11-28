"""Payment model definition."""

from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import DateTime, Numeric, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus


class Payment(Base, BaseEntity):
    """Payment entity."""

    __tablename__ = "payments"

    order_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    status: Mapped[PaymentStatus] = mapped_column(
        SQLEnum(PaymentStatus),
        default=PaymentStatus.PENDING,
        nullable=False,
    )
    method: Mapped[PaymentMethod] = mapped_column(
        SQLEnum(PaymentMethod),
        nullable=False,
    )
    transaction_id: Mapped[str | None] = mapped_column(
        String(100), nullable=True, unique=True, index=True
    )
    reference_code: Mapped[str | None] = mapped_column(
        String(64), nullable=True, unique=True, index=True
    )
    provider: Mapped[str | None] = mapped_column(String(32), nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
