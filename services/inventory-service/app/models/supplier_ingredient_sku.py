"""SupplierIngredientSku ORM mapping supplier SKUs to internal ingredients."""

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class SupplierIngredientSku(Base, BaseEntity):
    """Maps a vendor-specific SKU code to a single internal ingredient_id."""

    __tablename__ = "supplier_ingredient_skus"
    __table_args__ = (
        UniqueConstraint("supplier_id", "supplier_sku", name="uq_supplier_ingredient_sku"),
    )

    supplier_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("suppliers.id"),
        nullable=False,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    supplier_sku: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    supplier_item_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
