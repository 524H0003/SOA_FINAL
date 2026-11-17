"""Ingredient model definition."""

from sqlalchemy import Column, String, Text, Numeric
from app.core.database import Base
from shared.base_entity import BaseEntity


class Ingredient(Base, BaseEntity):
    """Ingredient entity."""

    __tablename__ = "ingredients"

    name = Column(String(100), nullable=False, unique=True, index=True)
    description = Column(Text, nullable=True)
    unit = Column(String(20), nullable=False, default="kg")
    cost_per_unit = Column(Numeric(10, 2), nullable=False, default=0)
    supplier_id = Column(String(36), nullable=True)