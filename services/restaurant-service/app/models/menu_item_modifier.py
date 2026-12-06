"""MenuItemModifier entity matching restaurant-service-erd.puml."""

from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.menu_item import MenuItem


class MenuItemModifier(Base, BaseEntity):
    """Portion or spice modifier attached to a MenuItem with BOM quantity factor."""

    __tablename__ = "menu_item_modifiers"

    menu_item_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("menu_items.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    quantity_factor: Mapped[Decimal] = mapped_column(
        Numeric(6, 2),
        nullable=False,
        default=Decimal("1.00"),
    )
    price_delta: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal("0.00"),
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    menu_item: Mapped[MenuItem] = relationship(back_populates="modifiers")
