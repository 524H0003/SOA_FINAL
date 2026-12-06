"""Warehouse ORM model matching inventory-service-erd.puml (UC-019)."""

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Warehouse(Base, BaseEntity):
    """Branch warehouse adhering to the 1 branch = 1 default warehouse model."""

    __tablename__ = "warehouses"

    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_type: Mapped[str] = mapped_column(String(50), nullable=False, default="GENERAL")
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
