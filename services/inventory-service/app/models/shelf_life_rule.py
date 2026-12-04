"""ShelfLifeRule ORM model matching inventory-service-erd.puml (UC-038)."""

from app.core.database import Base
from app.models.shelf_life_item_type import ShelfLifeItemType
from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class ShelfLifeRule(Base, BaseEntity):
    """Secondary shelf-life rule for an ingredient configured by IT_ADMIN."""

    __tablename__ = "shelf_life_rules"

    ingredient_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("ingredients.id"),
        unique=True,
        nullable=False,
        index=True,
    )
    item_type: Mapped[ShelfLifeItemType] = mapped_column(
        SQLEnum(ShelfLifeItemType),
        default=ShelfLifeItemType.RAW_OPENED,
        nullable=False,
    )
    shelf_life_hours: Mapped[int] = mapped_column(Integer, nullable=False)
    storage_condition: Mapped[str] = mapped_column(String(100), nullable=False, default="CHILLED")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
