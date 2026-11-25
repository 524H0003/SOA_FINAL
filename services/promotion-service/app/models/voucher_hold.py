"""VoucherHold model definition."""

from __future__ import annotations

import enum
from datetime import datetime
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.voucher import Voucher


class VoucherHoldStatus(enum.StrEnum):
    """Voucher hold status enumeration."""

    ACTIVE = "active"
    PAYMENT_PENDING = "payment_pending"
    CONSUMED = "consumed"
    RELEASED = "released"
    EXPIRED = "expired"


class VoucherHold(Base, BaseEntity):
    """VoucherHold entity for reserving voucher usage during checkout."""

    __tablename__ = "voucher_holds"

    voucher_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("vouchers.id"), nullable=False, index=True
    )
    order_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    checkout_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    quote_version: Mapped[int] = mapped_column(nullable=False)
    status: Mapped[VoucherHoldStatus] = mapped_column(
        SQLEnum(VoucherHoldStatus), default=VoucherHoldStatus.ACTIVE, nullable=False
    )
    expires_at: Mapped[datetime] = mapped_column(nullable=False)
    confirmed_at: Mapped[datetime | None] = mapped_column(nullable=True)
    consumed_at: Mapped[datetime | None] = mapped_column(nullable=True)
    released_at: Mapped[datetime | None] = mapped_column(nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    voucher: Mapped[Voucher] = relationship(
        "Voucher", back_populates="holds"
    )
