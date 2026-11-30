"""IngredientPriceHistory ORM model matching inventory-service-erd.puml (UC-037)."""

from datetime import UTC, datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class IngredientPriceHistory(Base, BaseEntity):
    """Immutable audit record of ingredient unit_cost updates."""

    __tablename__ = "ingredient_price_histories"

    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    old_unit_cost: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    new_unit_cost: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    updated_by: Mapped[str] = mapped_column(String(36), nullable=False)
    effective_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
