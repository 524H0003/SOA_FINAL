"""Database setup, dynamic session dependency, and 8-table model registration."""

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
    """Service-owned SQLAlchemy declarative base for Payment Service."""


engine: Engine = create_engine_from_settings(settings)
SessionLocal = create_session_factory(engine)


def init_database() -> None:
    """Register all 8 Payment Service ERD models and create tables."""
    from app.models.event_outbox import EventOutbox  # noqa: F401, PLC0415
    from app.models.payment_attempt import PaymentAttempt  # noqa: F401, PLC0415
    from app.models.payment_gateway_config import PaymentGatewayConfig  # noqa: F401, PLC0415
    from app.models.payment_result import PaymentResult  # noqa: F401, PLC0415
    from app.models.processed_event import ProcessedEvent  # noqa: F401, PLC0415
    from app.models.receipt import Receipt  # noqa: F401, PLC0415
    from app.models.session_settlement import SessionSettlement  # noqa: F401, PLC0415
    from app.models.tip_record import TipRecord  # noqa: F401, PLC0415

    init_db(Base.metadata, engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy Session dynamically using the current SessionLocal."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
