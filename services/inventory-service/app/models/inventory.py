"""Inventory model definition."""

from sqlalchemy import Column, String, Numeric, Integer
from app.core.database import Base
from shared.base_entity import BaseEntity


class Inventory(Base, BaseEntity):
    """Inventory entity."""

    __tablename__ = "inventories"

    ingredient_id = Column(String(36), nullable=False, index=True)
    quantity = Column(Numeric(10, 2), nullable=False, default=0)
    unit = Column(String(20), nullable=False, default="kg")
    min_threshold = Column(Numeric(10, 2), nullable=False, default=10)
    max_threshold = Column(Numeric(10, 2), nullable=False, default=1000)