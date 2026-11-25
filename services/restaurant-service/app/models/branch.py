"""Branch model definition."""

import enum

from app.core.database import Base
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class BranchStatus(enum.StrEnum):
    """Branch service status."""

    OPEN = "open"
    CLOSED = "closed"


class Branch(Base, BaseEntity):
    """Branch entity."""

    __tablename__ = "branches"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    status: Mapped[BranchStatus] = mapped_column(
        SQLEnum(BranchStatus), nullable=False, default=BranchStatus.OPEN
    )
    restaurant_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
