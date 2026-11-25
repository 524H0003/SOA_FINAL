"""TableSession definition."""

from datetime import UTC, datetime

from app.core.database import Base
from app.models.table_session_status import TableSessionStatus
from sqlalchemy import DateTime, ForeignKey, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class TableSession(Base, BaseEntity):
    """Table session entity."""

    __tablename__ = "table_sessions"

    table_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("tables.id"), nullable=False, index=True
    )
    branch_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("branches.id"), nullable=False, index=True
    )
    opened_by: Mapped[str] = mapped_column(String(36), nullable=False)  # user_id
    status: Mapped[TableSessionStatus] = mapped_column(
        SQLEnum(TableSessionStatus), nullable=False, default=TableSessionStatus.OPEN
    )
    opened_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(UTC)
    )
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    closed_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
