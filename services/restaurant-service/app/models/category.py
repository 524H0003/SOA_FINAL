"""Category entity matching restaurant-service-erd.puml."""

from __future__ import annotations

from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.menu_item import MenuItem
    from app.models.restaurant import Restaurant


class Category(Base, BaseEntity):
    """Menu category ordered by display_order within a restaurant."""

    __tablename__ = "categories"

    restaurant_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("restaurants.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    restaurant: Mapped[Restaurant] = relationship(back_populates="categories")
    menu_items: Mapped[list[MenuItem]] = relationship(back_populates="category")
