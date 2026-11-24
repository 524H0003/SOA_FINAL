"""OrderItem model definition."""

from sqlalchemy import Column, String, Numeric, Integer, ForeignKey
from app.core.database import Base
from shared.base_entity import BaseEntity


class OrderItem(Base, BaseEntity):
    """Order item entity."""

    __tablename__ = "order_items"

    order_id = Column(String(36), ForeignKey("orders.id"), nullable=False, index=True)
    menu_item_id = Column(String(36), nullable=False)
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Numeric(10, 2), nullable=False)
    total_price = Column(Numeric(10, 2), nullable=False)