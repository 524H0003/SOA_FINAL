"""User model definition according to Database ERD."""

from sqlalchemy import Column, String, Date, Integer
from sqlalchemy.orm import relationship
from app.core.database import Base
from shared.base_entity import BaseEntity


class User(Base, BaseEntity):
    """User entity storing credentials and payer profile information."""

    __tablename__ = "users"

    email = Column(String(100), unique=True, index=True, nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(100), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    permissions_bitmask = Column(Integer, default=0, nullable=False)

    addresses = relationship(
        "Address",
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
