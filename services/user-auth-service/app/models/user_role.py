"""UserRole lookup table storing 16-bit RBAC bitmask mappings."""

from __future__ import annotations

from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class UserRole(Base, BaseEntity):
    """Role definition mapped to a 16-bit RBAC permission bitmask."""

    __tablename__ = "user_role"

    role_name: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    role_bitmask: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str | None] = mapped_column(String(255), nullable=True)

    users: Mapped[list[User]] = relationship(back_populates="role")

    __table_args__ = (UniqueConstraint("role_name", name="uq_user_role_role_name"),)
