"""Voucher model definition."""

import enum
from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class VoucherStatus(enum.StrEnum):
    """Voucher status enumeration."""

    ACTIVE = "active"
    INACTIVE = "inactive"
    EXHAUSTED = "exhausted"
    EXPIRED = "expired"


class Voucher(Base, BaseEntity):
    """Voucher entity for individual voucher codes within a campaign."""

    __tablename__ = "vouchers"

    campaign_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("campaigns.id"), nullable=False, index=True
    )
    code: Mapped[str] = mapped_column(
        String(50), nullable=False, unique=True, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    discount_type: Mapped[str] = mapped_column(String(20), nullable=False)
    discount_value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    min_order_amount: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    max_discount_amount: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    usage_limit: Mapped[int | None] = mapped_column(nullable=True)
    used_count: Mapped[int] = mapped_column(default=0, nullable=False)
    status: Mapped[VoucherStatus] = mapped_column(
        SQLEnum(VoucherStatus), default=VoucherStatus.ACTIVE, nullable=False
    )
    valid_from: Mapped[datetime] = mapped_column(nullable=False)
    valid_until: Mapped[datetime] = mapped_column(nullable=False)

    campaign: Mapped["Campaign"] = relationship(
        "Campaign", back_populates="vouchers"
    )
    holds: Mapped[list["VoucherHold"]] = relationship(
        "VoucherHold", back_populates="voucher", cascade="all, delete-orphan"
    )
