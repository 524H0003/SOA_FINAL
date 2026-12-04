"""LabelTemplateConfig ORM model matching inventory-service-erd.puml (UC-038)."""

from app.core.database import Base
from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class LabelTemplateConfig(Base, BaseEntity):
    """Thermal Date label layout configuration owned by IT_ADMIN."""

    __tablename__ = "label_template_configs"

    header_title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="HAIDILAO KITCHEN DATE LABEL",
    )
    show_type_badge: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    show_started_at: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    show_created_by: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    storage_note: Mapped[str | None] = mapped_column(Text, nullable=True)
