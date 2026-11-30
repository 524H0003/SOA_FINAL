"""RecipeItem ORM model matching inventory-service-erd.puml (UC-020)."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class RecipeItem(Base, BaseEntity):
    """Ingredient consumption line inside a versioned dish BOM."""

    __tablename__ = "recipe_items"

    recipe_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("recipes.id"),
        nullable=False,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    quantity_per_unit: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
