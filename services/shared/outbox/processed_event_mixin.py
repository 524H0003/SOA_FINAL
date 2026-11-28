"""Portable SQLAlchemy mixin for service-owned processed_events deduplication tables."""

from datetime import UTC, datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column


class ProcessedEventMixin:
    """Mixin matching ERD processed_events schema with single PK event_id."""

    event_id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        nullable=False,
    )
    consumer_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    processed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
