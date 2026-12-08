"""DailyStockAvailability ORM model syncing BOM availability across KDS and Orders."""

from datetime import date

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, Date, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class DailyStockAvailability(Base, BaseEntity):
    """Per-shift computed dish availability derived from active BOM and warehouse stock."""

    __tablename__ = "daily_stock_availability"
    __table_args__ = (
        UniqueConstraint("branch_id", "shift_date", "menu_item_id", name="uq_daily_stock_avail"),
    )

    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    shift_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    menu_item_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    max_servings: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    main_max_servings: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_low_stock: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    needs_replenishment: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    limiting_ingredient_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
