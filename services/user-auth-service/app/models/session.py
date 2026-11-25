"""User Session model for DB-backed sessions with refresh token rotation."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import TYPE_CHECKING

from app.core.database import Base
from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.user import User


class UserSession(Base, BaseEntity):
    """User session with refresh token rotation and inactivity tracking."""

    __tablename__ = "user_sessions"

    user_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    refresh_token_hash: Mapped[str] = mapped_column(
        String(255), nullable=False, unique=True, index=True
    )
    refresh_expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        comment="When the refresh token expires (60 days from creation)",
    )
    last_seen: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
        comment="Last activity timestamp for inactivity timeout (5 min)",
    )
    revoked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        comment="When the session was revoked (logout, role change, etc.)",
    )
    user_agent: Mapped[str | None] = mapped_column(String(500), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)

    # Relationship
    user: Mapped[User] = relationship(back_populates="sessions")

    # Indexes
    __table_args__ = (
        Index("ix_user_sessions_user_active", "user_id", "revoked_at"),
        Index("ix_user_sessions_refresh_expires", "refresh_expires_at"),
    )

    def is_active(self) -> bool:
        """Check if session is active (not revoked and not expired)."""
        now = datetime.now(UTC)
        return self.revoked_at is None and self.refresh_expires_at > now

    def is_inactive(self, inactivity_minutes: int = 5) -> bool:
        """Check if session has been inactive for too long."""
        if self.revoked_at is not None:
            return True
        now = datetime.now(UTC)
        last_seen = self.last_seen
        # Handle timezone-naive datetimes from DB
        if last_seen.tzinfo is None:
            last_seen = last_seen.replace(tzinfo=UTC)
        inactive_threshold = now - last_seen
        return inactive_threshold.total_seconds() > (inactivity_minutes * 60)
