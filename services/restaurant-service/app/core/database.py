"""Database setup, dynamic session dependency, and model registration."""

from collections.abc import Generator

from app.core.config import settings
from sqlalchemy import Engine
from sqlalchemy.orm import DeclarativeBase, Session

from shared.database import (
    create_engine_from_settings,
    create_session_factory,
    init_db,
)


class Base(DeclarativeBase):
    """Declarative model registry owned by Restaurant Service."""

    pass


engine: Engine = create_engine_from_settings(settings)
SessionLocal = create_session_factory(engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a database session from the active SessionLocal so test patching applies."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_database() -> None:
    """Register all 13 service ORM models and initialize database tables."""
    from app.models.branch import Branch  # noqa: F401, PLC0415
    from app.models.category import Category  # noqa: F401, PLC0415
    from app.models.customer_review import CustomerReview  # noqa: F401, PLC0415
    from app.models.event_outbox import EventOutbox  # noqa: F401, PLC0415
    from app.models.menu_item import MenuItem  # noqa: F401, PLC0415
    from app.models.menu_item_modifier import MenuItemModifier  # noqa: F401, PLC0415
    from app.models.portal_config import PortalConfig  # noqa: F401, PLC0415
    from app.models.processed_event import ProcessedEvent  # noqa: F401, PLC0415
    from app.models.restaurant import Restaurant  # noqa: F401, PLC0415
    from app.models.service_call import ServiceCall  # noqa: F401, PLC0415
    from app.models.table import Table  # noqa: F401, PLC0415
    from app.models.table_operation import TableOperation  # noqa: F401, PLC0415
    from app.models.table_session import TableSession  # noqa: F401, PLC0415
    from app.models.tax_config import TaxConfig  # noqa: F401, PLC0415

    init_db(Base.metadata, engine)
