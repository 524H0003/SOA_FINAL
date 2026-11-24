"""Promotion model definition."""

from sqlalchemy import Column, String, DateTime, Numeric, Integer, Text, Boolean

from app.core.database import Base
from shared.base_entity import BaseEntity


class Promotion(Base, BaseEntity):
    """Promotion entity."""

    __tablename__ = "promotions"

    code = Column(String(50), nullable=False, unique=True, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    type = Column(
        String(20),
        nullable=False,
    )
    value = Column(Numeric(10, 2), nullable=False)  # percentage or fixed amount
    min_order_amount = Column(Numeric(10, 2), nullable=True)
    max_discount_amount = Column(Numeric(10, 2), nullable=True)
    usage_limit = Column(Integer, nullable=True)
    used_count = Column(Integer, default=0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    valid_from = Column(DateTime, nullable=False)
    valid_until = Column(DateTime, nullable=False)