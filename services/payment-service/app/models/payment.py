"""Payment model definition."""

from datetime import datetime
from sqlalchemy import Column, String, DateTime, Numeric, Enum as SQLEnum
import enum

from app.core.database import Base
from shared.base_entity import BaseEntity


class PaymentStatus(str, enum.Enum):
    """Payment status enumeration."""
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"

class PaymentMethod(str, enum.Enum):
    """Payment method enumeration."""
    CASH = "cash"
    CARD = "card"
    BANK_TRANSFER = "bank_transfer"
    E_WALLET = "e_wallet"

class Payment(Base, BaseEntity):
    """Payment entity."""

    __tablename__ = "payments"

    order_id = Column(String(36), nullable=False, index=True)
    amount = Column(Numeric(12, 2), nullable=False)
    status = Column(
        SQLEnum(PaymentStatus),
        default=PaymentStatus.PENDING,
        nullable=False,
    )
    method = Column(
        SQLEnum(PaymentMethod),
        nullable=False,
    )
    transaction_id = Column(String(100), nullable=True, unique=True, index=True)
    paid_at = Column(DateTime, nullable=True)