"""Restaurant entity matching restaurant-service-erd.puml."""

from __future__ import annotations

from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.branch import Branch
    from app.models.category import Category


class Restaurant(Base, BaseEntity):
    """Restaurant brand root entity owning branches and menu categories."""

    __tablename__ = "restaurants"

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    image_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    branches: Mapped[list[Branch]] = relationship(back_populates="restaurant")
    categories: Mapped[list[Category]] = relationship(back_populates="restaurant")
