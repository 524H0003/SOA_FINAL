"""Recipe model definition."""

from __future__ import annotations

from decimal import Decimal
from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.ingredient import Ingredient


class Recipe(Base, BaseEntity):
    """Recipe (BOM) entity linking menu items to ingredients."""

    __tablename__ = "recipes"

    menu_item_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    ingredient_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("ingredients.id"), nullable=False, index=True
    )
    quantity_per_portion: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)

    ingredient: Mapped[Ingredient] = relationship(back_populates="recipes")
