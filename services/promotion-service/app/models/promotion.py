"""Promotion model definition - legacy model, kept for backward compatibility.

This model is deprecated. Use Campaign, Voucher, and VoucherHold
instead.
"""

import enum
from datetime import datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PromotionType(enum.StrEnum):
    """Promotion type enumeration (legacy)."""

    PERCENTAGE = "percentage"
    FIXED_AMOUNT = "fixed_amount"


class Promotion(Base, BaseEntity):
    """Promotion entity (legacy)."""

    __tablename__ = "promotions"

    code: Mapped[str] = mapped_column(
        String(50), nullable=False, unique=True, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    type: Mapped[PromotionType] = mapped_column(
        SQLEnum(PromotionType), nullable=False
    )
    value: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    min_order_amount: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    max_discount_amount: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    usage_limit: Mapped[int | None] = mapped_column(nullable=True)
    used_count: Mapped[int] = mapped_column(default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)
    valid_from: Mapped[datetime] = mapped_column(nullable=False)
    valid_until: Mapped[datetime] = mapped_column(nullable=False)
