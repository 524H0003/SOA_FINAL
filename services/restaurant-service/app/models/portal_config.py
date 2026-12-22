"""PortalConfig entity storing customer storefront banner slides and announcement."""

from __future__ import annotations

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PortalConfig(Base, BaseEntity):
    """Storefront banner carousel and announcement configuration."""

    __tablename__ = "portal_configs"

    config_key: Mapped[str] = mapped_column(
        String(64), nullable=False, unique=True, default="default"
    )
    slides_json: Mapped[list[dict[str, str]]] = mapped_column(JSON, nullable=False, default=list)
    announcement_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    announcement_text: Mapped[str] = mapped_column(Text, nullable=False, default="")
