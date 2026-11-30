"""PrepTemplate ORM model matching inventory-service-erd.puml (UC-038)."""

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PrepTemplate(Base, BaseEntity):
    """Semi-finished kitchen preparation template derived from a source ingredient."""

    __tablename__ = "prep_templates"

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    source_ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    prep_shelf_life_hours: Mapped[int] = mapped_column(Integer, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
