"""StockIssue ORM model supporting UC-022 issue and kitchen pick confirmation."""

from datetime import datetime
from decimal import Decimal

from app.core.database import Base
from app.models.stock_issue_status import StockIssueStatus
from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class StockIssue(Base, BaseEntity):
    """Outgoing stock issue or kitchen pick verification record (UC-022)."""

    __tablename__ = "stock_issues"

    warehouse_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("warehouses.id"),
        nullable=False,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    quantity_issued: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    unit: Mapped[str] = mapped_column(String(20), nullable=False)
    reference_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    reference_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    status: Mapped[StockIssueStatus] = mapped_column(
        SQLEnum(StockIssueStatus),
        default=StockIssueStatus.DRAFT,
        nullable=False,
        index=True,
    )
    deducted_stock: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    issued_by: Mapped[str] = mapped_column(String(36), nullable=False)
    confirmed_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
