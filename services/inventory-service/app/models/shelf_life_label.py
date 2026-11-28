"""ShelfLifeLabel ORM model matching inventory-service-erd.puml (UC-039)."""

from datetime import UTC, datetime
from decimal import Decimal

from shared.base_entity import BaseEntity
from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.shelf_life_item_type import ShelfLifeItemType
from app.models.shelf_life_label_status import ShelfLifeLabelStatus


class ShelfLifeLabel(Base, BaseEntity):
    """Printed kitchen Date label tracking ACTIVE -> PENDING_DISPOSAL -> DISPOSED."""

    __tablename__ = "shelf_life_labels"

    rule_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("shelf_life_rules.id"),
        nullable=True,
        index=True,
    )
    prep_template_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("prep_templates.id"),
        nullable=True,
        index=True,
    )
    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        nullable=False,
        index=True,
    )
    branch_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    label_type: Mapped[ShelfLifeItemType] = mapped_column(
        SQLEnum(ShelfLifeItemType),
        nullable=False,
    )
    batch_qty_label: Mapped[str] = mapped_column(String(50), nullable=False)
    deduct_stock_qty: Mapped[Decimal] = mapped_column(Numeric(12, 4), nullable=False)
    status: Mapped[ShelfLifeLabelStatus] = mapped_column(
        SQLEnum(ShelfLifeLabelStatus),
        default=ShelfLifeLabelStatus.ACTIVE,
        nullable=False,
        index=True,
    )
    printed_by: Mapped[str] = mapped_column(String(36), nullable=False)
    prepared_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
    )
    effective_expiry_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    disposal_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    reported_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    disposed_by: Mapped[str | None] = mapped_column(String(36), nullable=True)
    disposed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
