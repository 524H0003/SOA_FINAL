"""Database setup, dynamic session dependency, and 5-table model registration."""

from collections.abc import Generator

from shared.database import (
    create_engine_from_settings,
    create_session_factory,
    init_db,
)
from sqlalchemy import Engine
from sqlalchemy.orm import DeclarativeBase, Session

from app.core.config import settings


class Base(DeclarativeBase):
    """Service-owned SQLAlchemy declarative base for Promotion Service."""


engine: Engine = create_engine_from_settings(settings)
SessionLocal = create_session_factory(engine)


def init_database() -> None:
    """Register all 5 Promotion Service ERD models and create tables."""
    # local imports keep the ORM models free of a circular import on Base
    from app.models.campaign import Campaign  # noqa: F401, PLC0415
    from app.models.event_outbox import EventOutbox  # noqa: F401, PLC0415
    from app.models.processed_event import ProcessedEvent  # noqa: F401, PLC0415
    from app.models.voucher_hold import VoucherHold  # noqa: F401, PLC0415
    from app.models.voucher_usage import VoucherUsage  # noqa: F401, PLC0415

    init_db(Base.metadata, engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy Session dynamically using the current SessionLocal."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
