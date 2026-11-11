"""Restaurant model definition."""

from datetime import datetime, timezone
from uuid import uuid4
from sqlalchemy import Column, String, DateTime, Text
from app.core.database import Base

class Restaurant(Base):
    """Restaurant entity."""

    __tablename__ = "restaurants"

    id = Column(
        String(36), primary_key=True, index=True, default=lambda: str(uuid4())
    )
    name = Column(String(100), nullable=False)
    address = Column(Text, nullable=True)
    phone = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )