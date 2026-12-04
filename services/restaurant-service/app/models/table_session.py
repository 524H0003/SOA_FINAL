"""TableSession entity matching restaurant-service-erd.puml and UC-010/UC-011."""

from __future__ import annotations

import secrets
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from app.core.database import Base
from app.models.table_session_status import TableSessionStatus
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.table import Table


class TableSession(Base, BaseEntity):
    """Active dining session carrying anti-IDOR qr_token and multi-round order counter."""

    __tablename__ = "table_sessions"

    table_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("tables.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    branch_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("branches.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    qr_token: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
        default=lambda: f"ses_{secrets.token_urlsafe(24)}",
    )
    round_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    opened_by: Mapped[str] = mapped_column(String(36), nullable=False)
    opened_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[TableSessionStatus] = mapped_column(
        SQLEnum(TableSessionStatus),
        nullable=False,
        default=TableSessionStatus.OPEN,
        index=True,
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    table: Mapped[Table] = relationship(back_populates="sessions")
