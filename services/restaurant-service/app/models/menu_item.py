"""MenuItem entity matching restaurant-service-erd.puml and menu-item-state.puml."""

from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, Boolean, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.kitchen_station import KitchenStation
from app.models.menu_item_badge import MenuItemBadge
from app.models.menu_item_state import MenuItemState

if TYPE_CHECKING:
    from app.models.category import Category
    from app.models.menu_item_modifier import MenuItemModifier


class MenuItem(Base, BaseEntity):
    """Dish entity carrying versioned price, station, badge, image, SOP steps, and modifiers."""

    __tablename__ = "menu_items"

    category_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("categories.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    station: Mapped[KitchenStation] = mapped_column(
        SQLEnum(KitchenStation),
        nullable=False,
        default=KitchenStation.HOT_POT,
        index=True,
    )
    price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    prep_time_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    image_key: Mapped[str | None] = mapped_column(Text, nullable=True)
    badge: Mapped[MenuItemBadge | None] = mapped_column(SQLEnum(MenuItemBadge), nullable=True)
    recipe_steps: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    state: Mapped[MenuItemState] = mapped_column(
        SQLEnum(MenuItemState),
        nullable=False,
        default=MenuItemState.AVAILABLE,
        index=True,
    )
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    category: Mapped[Category] = relationship(back_populates="menu_items")
    modifiers: Mapped[list[MenuItemModifier]] = relationship(back_populates="menu_item")
