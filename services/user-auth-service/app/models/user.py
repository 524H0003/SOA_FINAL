"""User model definition according to Database ERD."""

from __future__ import annotations

import enum
from typing import TYPE_CHECKING

from app.core.database import Base
from sqlalchemy import Date, ForeignKey, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.address import Address
    from app.models.session import UserSession
    from app.models.user_role import UserRole


class UserStatus(enum.StrEnum):
    """User account status."""

    ACTIVE = "active"
    INACTIVE = "inactive"
    SUSPENDED = "suspended"


class User(Base, BaseEntity):
    """User entity storing credentials and payer profile information."""

    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True, index=True, nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    date_of_birth: Mapped[Date | None] = mapped_column(Date, nullable=True)
    role_name: Mapped[str | None] = mapped_column(
        String(50),
        ForeignKey("user_roles.role_name", ondelete="SET NULL"),
        nullable=True,
        index=True,
        default="CUSTOMER",
    )
    status: Mapped[UserStatus] = mapped_column(
        SQLEnum(UserStatus),
        nullable=False,
        default=UserStatus.ACTIVE,
        index=True,
    )

    # Relationships
    addresses: Mapped[list[Address]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    sessions: Mapped[list[UserSession]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    role: Mapped[UserRole | None] = relationship(back_populates="users")

    @property
    def permissions_bitmask(self) -> int:
        """Get permissions bitmask from role."""
        if self.role:
            return int(self.role.role_bitmask)
        return 0
