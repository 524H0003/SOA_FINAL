"""Ingredient model definition."""

from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Text, Numeric
from app.core.database import Base

class Ingredient(Base):
    """Ingredient entity."""

    __tablename__ = "ingredients"

    id = Column(
        String(36), primary_key=True, index=True, default=lambda: str(uuid4())
    )
    name = Column(String(100), nullable=False, unique=True, index=True)
    description = Column(Text, nullable=True)
    unit = Column(String(20), nullable=False, default="kg")
    cost_per_unit = Column(Numeric(10, 2), nullable=False, default=0)
    supplier_id = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )