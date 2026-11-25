"""Ingredient model definition."""

from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Ingredient(Base, BaseEntity):
    """Ingredient entity."""

    __tablename__ = "ingredients"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    unit: Mapped[str] = mapped_column(String(20), nullable=False, default="kg")
    cost_per_unit: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    supplier_id: Mapped[str | None] = mapped_column(String(36), nullable=True)

    inventories: Mapped[list["Inventory"]] = relationship(
        "Inventory", back_populates="ingredient", cascade="all, delete-orphan"
    )
    recipes: Mapped[list["Recipe"]] = relationship(
        "Recipe", back_populates="ingredient", cascade="all, delete-orphan"
    )
    stock_receipts: Mapped[list["StockReceipt"]] = relationship(
        "StockReceipt", back_populates="ingredient", cascade="all, delete-orphan"
    )
    stock_issues: Mapped[list["StockIssue"]] = relationship(
        "StockIssue", back_populates="ingredient", cascade="all, delete-orphan"
    )
    stocktakes: Mapped[list["Stocktake"]] = relationship(
        "Stocktake", back_populates="ingredient", cascade="all, delete-orphan"
    )
    stock_adjustments: Mapped[list["StockAdjustment"]] = relationship(
        "StockAdjustment", back_populates="ingredient", cascade="all, delete-orphan"
    )
    ledger_entries: Mapped[list["InventoryLedger"]] = relationship(
        "InventoryLedger", back_populates="ingredient", cascade="all, delete-orphan"
    )
    holds: Mapped[list["Hold"]] = relationship(
        "Hold", back_populates="ingredient", cascade="all, delete-orphan"
    )
