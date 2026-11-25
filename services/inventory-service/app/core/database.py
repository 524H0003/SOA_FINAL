"""Database setup and session management."""

from shared.database import (
    create_engine_from_settings,
    create_get_db,
    create_session_factory,
    init_db,
)
from sqlalchemy import Engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    """Declarative model registry for this service."""

    pass


# Create engine from settings
engine: Engine = create_engine_from_settings(settings)

# Create session factory
SessionLocal = create_session_factory(engine)

# FastAPI dependency
get_db = create_get_db(SessionLocal)


# Initialize database tables
def init_database() -> None:
    """Initialize database tables."""
    init_db(Base.metadata, engine)
