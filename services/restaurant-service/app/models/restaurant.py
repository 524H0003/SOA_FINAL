"""Restaurant model definition."""

from app.core.database import Base
from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from shared.base_entity import BaseEntity


class Restaurant(Base, BaseEntity):
    """Restaurant entity."""

    __tablename__ = "restaurants"

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
