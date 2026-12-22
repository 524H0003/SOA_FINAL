"""Warehouse ORM model matching inventory-service-erd.puml (UC-019)."""

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.warehouse_type import WarehouseType


class Warehouse(Base, BaseEntity):
    """Branch warehouse adhering to the 1 branch = 1 default warehouse model."""

    __tablename__ = "warehouses"

    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    warehouse_type: Mapped[WarehouseType] = mapped_column(
        nullable=False, default=WarehouseType.MAIN
    )
    parent_warehouse_id: Mapped[str | None] = mapped_column(
        ForeignKey("warehouses.id"), nullable=True, index=True
    )
    storage_type: Mapped[str] = mapped_column(String(50), nullable=False, default="GENERAL")
    location: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    # Self-referential relationship for MAIN -> KITCHEN hierarchy
    parent_warehouse: Mapped["Warehouse | None"] = relationship(
        "Warehouse",
        remote_side="Warehouse.id",
        backref="child_warehouses",
        lazy="selectin",
    )
