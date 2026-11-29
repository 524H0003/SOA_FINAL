"""PortalConfig entity storing the customer home storefront configuration."""

from __future__ import annotations

from shared.base_entity import BaseEntity
from sqlalchemy import JSON, Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PortalConfig(Base, BaseEntity):
    """Single active storefront config (banner slides, events, announcement)."""

    __tablename__ = "portal_configs"

    config: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    updated_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
