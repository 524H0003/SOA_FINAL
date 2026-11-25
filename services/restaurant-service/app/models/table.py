"""Table module."""

from shared.base_entity import BaseEntity
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.table_status import TableStatus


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
