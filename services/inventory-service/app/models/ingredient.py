"""Ingredient model definition."""

from decimal import Decimal
from typing import TYPE_CHECKING

from app.core.database import Base
from sqlalchemy import Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.hold import Hold
    from app.models.inventory import Inventory
    from app.models.inventory_ledger import InventoryLedger
    from app.models.recipe import Recipe
    from app.models.stock_adjustment import StockAdjustment
    from app.models.stock_issue import StockIssue
    from app.models.stock_receipt import StockReceipt
    from app.models.stocktake import Stocktake


class Ingredient(Base, BaseEntity):
    """Ingredient entity."""

    __tablename__ = "ingredients"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    unit: Mapped[str] = mapped_column(String(20), nullable=False, default="kg")
    cost_per_unit: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    supplier_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)

    inventories: Mapped[list["Inventory"]] = relationship(
        "Inventory", back_populates="ingredient"
    )
    stock_receipts: Mapped[list["StockReceipt"]] = relationship(
        "StockReceipt", back_populates="ingredient"
    )
    stock_issues: Mapped[list["StockIssue"]] = relationship(
        "StockIssue", back_populates="ingredient"
    )
    stocktakes: Mapped[list["Stocktake"]] = relationship(
        "Stocktake", back_populates="ingredient"
    )
    stock_adjustments: Mapped[list["StockAdjustment"]] = relationship(
        "StockAdjustment", back_populates="ingredient"
    )
    ledger_entries: Mapped[list["InventoryLedger"]] = relationship(
        "InventoryLedger", back_populates="ingredient"
    )
    recipes: Mapped[list["Recipe"]] = relationship(
        "Recipe", back_populates="ingredient"
    )
    holds: Mapped[list["Hold"]] = relationship(
        "Hold", back_populates="ingredient"
    )
