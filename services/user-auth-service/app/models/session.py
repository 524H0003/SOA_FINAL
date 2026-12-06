"""UserSession model for DB-backed cookie sessions with rotation and sliding inactivity."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User


def _as_utc(value: datetime) -> datetime:
    """Normalize naive SQLite timestamps to timezone-aware UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


class UserSession(Base, BaseEntity):
    """Persistent session storing O(1)-indexed SHA-256 refresh hash and inactivity state."""

    __tablename__ = "sessions"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    session_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    last_seen_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    revoked_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(500), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)

    user: Mapped[User] = relationship(back_populates="sessions")

    __table_args__ = (
        Index("ix_sessions_user_active", "user_id", "revoked_at"),
        Index("ix_sessions_expires_at", "expires_at"),
    )

    def is_active(self) -> bool:
        """Return True when the session is neither revoked nor past expires_at."""
        now = datetime.now(UTC)
        return self.revoked_at is None and _as_utc(self.expires_at) > now

    def is_inactive(self, inactivity_minutes: int = 5) -> bool:
        """Return True when the session has exceeded sliding inactivity timeout."""
        if self.revoked_at is not None:
            return True
        now = datetime.now(UTC)
        elapsed_seconds = (now - _as_utc(self.last_seen_at)).total_seconds()
        return elapsed_seconds > (inactivity_minutes * 60)
