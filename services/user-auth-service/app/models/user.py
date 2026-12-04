"""User entity matching user-service-erd.puml and BR-001/BR-004/BR-017."""

from __future__ import annotations

from datetime import date
from typing import TYPE_CHECKING

from app.core.database import Base
from app.models.user_status import UserStatus
from sqlalchemy import Boolean, Date, ForeignKey, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.session import UserSession
    from app.models.user_role import UserRole


class User(Base, BaseEntity):
    """User account storing credentials, branch assignment, role, and soft-delete flags."""

    __tablename__ = "users"

    branch_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String(20), unique=True, index=True, nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(Date, nullable=True)
    role_name: Mapped[str] = mapped_column(
        String(50),
        ForeignKey("user_role.role_name", ondelete="RESTRICT"),
        nullable=False,
        index=True,
        default="CUSTOMER",
    )
    status: Mapped[UserStatus] = mapped_column(
        SQLEnum(UserStatus),
        nullable=False,
        default=UserStatus.ACTIVE,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    sessions: Mapped[list[UserSession]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    role: Mapped[UserRole | None] = relationship(back_populates="users")

    @property
    def permissions_bitmask(self) -> int:
        """Return live 16-bit RBAC bitmask from the linked UserRole row."""
        if self.role is not None:
            return int(self.role.role_bitmask)
        return 0
