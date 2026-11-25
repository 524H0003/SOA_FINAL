"""Models module."""

from sqlalchemy.orm import DeclarativeBase


class SharedBase(DeclarativeBase):
    """Shared declarative base for outbox models."""

    pass
