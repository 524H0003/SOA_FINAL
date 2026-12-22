"""ServiceCall entity implementing UC-043 customer table assistance calls."""

from __future__ import annotations

from datetime import datetime

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ServiceCall(Base, BaseEntity):
    """Customer assistance request raised from an active QR table session."""

    __tablename__ = "service_calls"

    branch_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("branches.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    session_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("table_sessions.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    table_number: Mapped[str] = mapped_column(String(20), nullable=False)
    request_type: Mapped[str] = mapped_column(String(100), nullable=False)
    resolved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    resolved_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
