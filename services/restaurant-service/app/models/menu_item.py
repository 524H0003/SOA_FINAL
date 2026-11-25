"""MenuItem model definition."""

import enum

from shared.base_entity import BaseEntity
from sqlalchemy import Enum as SQLEnum
from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class MenuItemState(enum.StrEnum):
    """Menu item state."""

    DRAFT = "draft"
    PUBLISHED = "published"
    UNAVAILABLE = "unavailable"
    ARCHIVED = "archived"


class MenuItem(Base, BaseEntity):
    """Menu item entity."""

    __tablename__ = "menu_items"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    sell_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    cost_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    category_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("categories.id"), nullable=False, index=True
    )
    preparation_time: Mapped[int] = mapped_column(Integer, default=15)
    state: Mapped[MenuItemState] = mapped_column(
        SQLEnum(MenuItemState), nullable=False, default=MenuItemState.DRAFT
    )
