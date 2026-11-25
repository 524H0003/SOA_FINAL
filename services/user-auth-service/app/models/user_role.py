"""User Role lookup table for RBAC."""

from __future__ import annotations

from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class UserRole(Base, BaseEntity):
    """User role lookup table with bitmask permissions."""

    __tablename__ = "user_roles"

    role_name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    role_bitmask: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    description: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Relationship
    users: Mapped[list[User]] = relationship(back_populates="role")

    __table_args__ = (
        UniqueConstraint("role_name", name="uq_user_roles_role_name"),
        UniqueConstraint("role_bitmask", name="uq_user_roles_role_bitmask"),
    )
