"""MenuItem model definition."""

from sqlalchemy import Column, String, Text, Numeric, Integer, ForeignKey
from app.core.database import Base
from shared.base_entity import BaseEntity


class MenuItem(Base, BaseEntity):
    """Menu item entity."""

    __tablename__ = "menu_items"

    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    sell_price = Column(Numeric(10, 2), nullable=False)
    cost_price = Column(Numeric(10, 2), nullable=False)
    category_id = Column(String(36), ForeignKey("categories.id"), nullable=False)
    preparation_time = Column(Integer, default=15)
    is_available = Column(String(10), default="true")