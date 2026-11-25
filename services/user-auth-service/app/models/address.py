"""Address model definition for user addresses."""

from __future__ import annotations

from typing import TYPE_CHECKING

from app.core.database import Base
from sqlalchemy import Boolean, Column, Float, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, relationship

from shared.base_entity import BaseEntity

if TYPE_CHECKING:
    from app.models.user import User


class Address(Base, BaseEntity):
    """Address entity storing physical address and coordinates for users."""

    __tablename__ = "addresses"

    user_id = Column(
        String(36),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Physical address (human-readable)
    street = Column(String(255), nullable=False, comment="Số nhà, tên đường")
    ward = Column(String(100), nullable=True, comment="Phường/Xã")
    district = Column(String(100), nullable=True, comment="Quận/Huyện")
    city = Column(String(100), nullable=False, comment="Thành phố/Tỉnh")
    country = Column(String(100), default="Vietnam", nullable=False, comment="Quốc gia")

    # Coordinates (precise location)
    latitude = Column(Float, nullable=False, comment="Vĩ độ (-90 đến 90)")
    longitude = Column(Float, nullable=False, comment="Kinh độ (-180 đến 180)")

    # Metadata
    label = Column(String(50), nullable=True, comment="Nhãn: Nhà, Công ty, Mặc định")
    is_default = Column(Boolean, default=False, nullable=False, comment="Địa chỉ mặc định")

    # Relationship
    user: Mapped[User] = relationship(back_populates="addresses")

    # Composite indexes for common queries
    __table_args__ = (
        Index("ix_addresses_user_default", "user_id", "is_default"),
        Index("ix_addresses_location", "city", "district", "ward"),
    )
