"""Table and TableSession model definitions."""

import enum
from datetime import UTC, datetime

from app.core.database import Base
from sqlalchemy import DateTime, ForeignKey, Integer, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class TableStatus(enum.StrEnum):
    """Table status."""

    AVAILABLE = "available"
    OCCUPIED = "occupied"
    RESERVED = "reserved"
    MAINTENANCE = "maintenance"


class Table(Base, BaseEntity):
    """Table entity."""

    __tablename__ = "tables"

    number: Mapped[str] = mapped_column(String(20), nullable=False)
    capacity: Mapped[int] = mapped_column(Integer, nullable=False, default=4)
    status: Mapped[TableStatus] = mapped_column(
        SQLEnum(TableStatus), nullable=False, default=TableStatus.AVAILABLE
    )
    branch_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("branches.id"), nullable=False, index=True
    )


class TableSessionStatus(enum.StrEnum):
    """Table session status."""

    OPEN = "open"
    CLOSED = "closed"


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
    closed_by: Mapped[str | None] = mapped_column(String(36), nullable=True)  # user_id
