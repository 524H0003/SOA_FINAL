"""Table entity matching restaurant-service-erd.puml and UC-010."""

from __future__ import annotations

import secrets
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.table_status import TableStatus

if TYPE_CHECKING:
    from app.models.branch import Branch
    from app.models.table_session import TableSession


class Table(Base, BaseEntity):
    """Dining table belonging to a branch and area with unique table_number and QR token."""

    __tablename__ = "tables"

    branch_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("branches.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    table_number: Mapped[str] = mapped_column(String(20), nullable=False)
    area_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        default="Main Hall",
        index=True,
    )
    qr_token: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True,
        default=lambda: f"tbl_{secrets.token_urlsafe(24)}",
    )
    capacity: Mapped[int] = mapped_column(Integer, nullable=False, default=4)
    status: Mapped[TableStatus] = mapped_column(
        SQLEnum(TableStatus),
        nullable=False,
        default=TableStatus.AVAILABLE,
        index=True,
    )
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    branch: Mapped[Branch] = relationship(back_populates="tables")
    sessions: Mapped[list[TableSession]] = relationship(back_populates="table")

    __table_args__ = (
        UniqueConstraint("branch_id", "table_number", name="uq_tables_branch_table_number"),
    )
