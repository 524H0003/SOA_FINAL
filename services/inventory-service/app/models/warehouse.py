"""Warehouse model definition."""

from shared.base_entity import BaseEntity
from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Warehouse(Base, BaseEntity):
    """Warehouse entity."""

    __tablename__ = "warehouses"

    code: Mapped[str] = mapped_column(String(50), nullable=False, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    inventories: Mapped[list["Inventory"]] = relationship(
        "Inventory", back_populates="warehouse", cascade="all, delete-orphan"
    )
    stock_receipts: Mapped[list["StockReceipt"]] = relationship(
        "StockReceipt", back_populates="warehouse", cascade="all, delete-orphan"
    )
    stock_issues: Mapped[list["StockIssue"]] = relationship(
        "StockIssue", back_populates="warehouse", cascade="all, delete-orphan"
    )
    stocktakes: Mapped[list["Stocktake"]] = relationship(
        "Stocktake", back_populates="warehouse", cascade="all, delete-orphan"
    )
    stock_adjustments: Mapped[list["StockAdjustment"]] = relationship(
        "StockAdjustment", back_populates="warehouse", cascade="all, delete-orphan"
    )
    ledger_entries: Mapped[list["InventoryLedger"]] = relationship(
        "InventoryLedger", back_populates="warehouse", cascade="all, delete-orphan"
    )
    holds: Mapped[list["Hold"]] = relationship(
        "Hold", back_populates="warehouse", cascade="all, delete-orphan"
    )
