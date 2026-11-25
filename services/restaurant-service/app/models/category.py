"""Category model definition."""

from app.core.database import Base
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class Category(Base, BaseEntity):
    """Category entity."""

    __tablename__ = "categories"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    restaurant_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("restaurants.id"), nullable=False, index=True
    )
