"""KitchenStation entity for manageable KDS preparation stations (UC-017)."""

from __future__ import annotations

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class KitchenStation(Base, BaseEntity):
    """Manageable KDS preparation station with stable code, display name, and ordering."""

    __tablename__ = "kitchen_stations"

    code: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        unique=True,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    display_order: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, index=True
    )
    is_deleted: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, index=True
    )
