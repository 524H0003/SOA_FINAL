"""MenuItem model definition."""

from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Text, Numeric, Integer, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class MenuItem(Base):
    """Menu item entity."""

    __tablename__ = "menu_items"

    id = Column(
        String(36), primary_key=True, index=True, default=lambda: str(uuid4())
    )
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    sell_price = Column(Numeric(10, 2), nullable=False)
    cost_price = Column(Numeric(10, 2), nullable=False)
    category_id = Column(String(36), ForeignKey("categories.id"), nullable=False)
    preparation_time = Column(Integer, default=15)
    is_available = Column(String(10), default="true")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )