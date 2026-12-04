"""TableOperation entity auditing merge/transfer/split table actions."""

from __future__ import annotations

from app.core.database import Base
from app.models.table_operation_type import TableOperationType
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class TableOperation(Base, BaseEntity):
    """Audit record for MERGE, TRANSFER, or SPLIT operations on tables."""

    __tablename__ = "table_operations"

    table_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("tables.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    target_table_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("tables.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    operation_type: Mapped[TableOperationType] = mapped_column(
        SQLEnum(TableOperationType),
        nullable=False,
    )
    session_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("table_sessions.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )
    operated_by: Mapped[str] = mapped_column(String(36), nullable=False)
