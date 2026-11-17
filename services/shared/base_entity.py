"""Reusable SQLAlchemy base entity for all service models."""

from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from sqlalchemy import Column, DateTime, String
from sqlalchemy.orm import declared_attr


class BaseEntity:
    """Mixin providing UUIDv4 identity and UTC audit timestamps."""

    @declared_attr
    def id(cls) -> Any:
        """Generate a UUIDv4 string primary key for each entity."""
        return Column(
            String(36),
            primary_key=True,
            index=True,
            default=lambda: str(uuid4()),
        )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )
