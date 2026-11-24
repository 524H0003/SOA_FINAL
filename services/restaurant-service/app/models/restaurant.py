"""Restaurant model definition."""

from sqlalchemy import Column, String, Text
from app.core.database import Base
from shared.base_entity import BaseEntity


class Restaurant(Base, BaseEntity):
    """Restaurant entity."""

    __tablename__ = "restaurants"

    name = Column(String(100), nullable=False)
    address = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)