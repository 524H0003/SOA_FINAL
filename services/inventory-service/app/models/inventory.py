"""Inventory model definition."""

from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Numeric, Integer
from app.core.database import Base

class Inventory(Base):
    """Inventory entity."""

    __tablename__ = "inventories"

    id = Column(
        String(36), primary_key=True, index=True, default=lambda: str(uuid4())
    )
    ingredient_id = Column(String(36), nullable=False, index=True)
    quantity = Column(Numeric(10, 2), nullable=False, default=0)
    unit = Column(String(20), nullable=False, default="kg")
    min_threshold = Column(Numeric(10, 2), nullable=False, default=10)
    max_threshold = Column(Numeric(10, 2), nullable=False, default=1000)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )