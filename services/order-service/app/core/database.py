"""Database setup, dynamic session dependency, and 5-table model registration."""

from collections.abc import Generator

from app.core.config import settings
from sqlalchemy import Engine, text
from sqlalchemy.orm import DeclarativeBase, Session

from shared.database import (
    create_engine_from_settings,
    create_session_factory,
    init_db,
)


class Base(DeclarativeBase):
    """Declarative model registry owned exclusively by Order Service."""

    pass


engine: Engine = create_engine_from_settings(settings)
SessionLocal = create_session_factory(engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session dynamically from the active SessionLocal."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_database() -> None:
    """Register all 5 Order Service ORM models and create tables."""
    from app.models.event_outbox import EventOutbox  # noqa: F401, PLC0415
    from app.models.order import Order  # noqa: F401, PLC0415
    from app.models.order_item import OrderItem  # noqa: F401, PLC0415
    from app.models.processed_event import ProcessedEvent  # noqa: F401, PLC0415
    from app.models.quote import Quote  # noqa: F401, PLC0415
    from app.models.quote_status import QuoteStatus  # noqa: PLC0415

    init_db(Base.metadata, engine)
    if engine.dialect.name == "postgresql":
        with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
            for member in QuoteStatus:
                conn.execute(
                    text(f"ALTER TYPE quotestatus ADD VALUE IF NOT EXISTS '{member.value}'")
                )
