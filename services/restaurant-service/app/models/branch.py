"""Branch entity matching restaurant-service-erd.puml."""

from __future__ import annotations

from typing import TYPE_CHECKING

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.restaurant import Restaurant
    from app.models.table import Table
    from app.models.tax_config import TaxConfig


class Branch(Base, BaseEntity):
    """Physical restaurant branch with serving toggle and FK to restaurants."""

    __tablename__ = "branches"

    restaurant_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("restaurants.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    is_serving: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)

    restaurant: Mapped[Restaurant] = relationship(back_populates="branches")
    tables: Mapped[list[Table]] = relationship(back_populates="branch")
    tax_configs: Mapped[list[TaxConfig]] = relationship(back_populates="branch")
