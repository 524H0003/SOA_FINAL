"""Ingredient ORM model matching inventory-service-erd.puml (UC-018, UC-037)."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Ingredient(Base, BaseEntity):
    """Catalog ingredient with unit cost, low-stock threshold, and opened shelf life."""

    __tablename__ = "ingredients"

    sku: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True, index=True)
    name: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(100), nullable=False, default="GENERAL")
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    unit_cost: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    min_threshold: Mapped[Decimal] = mapped_column(
        Numeric(12, 4),
        nullable=False,
        default=Decimal("0.0000"),
    )
    opened_shelf_life_hours: Mapped[int] = mapped_column(Integer, nullable=False, default=24)
    storage_condition: Mapped[str] = mapped_column(String(100), nullable=False, default="0-5°C")
    supplier_ref: Mapped[str | None] = mapped_column(String(255), nullable=True)
    specification: Mapped[str | None] = mapped_column(String(255), nullable=True)
    usage_instructions: Mapped[str | None] = mapped_column(Text, nullable=True)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
