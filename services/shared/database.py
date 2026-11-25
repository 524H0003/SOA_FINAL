"""Shared database utilities for all services."""

from collections.abc import Callable, Generator
from typing import Protocol

from sqlalchemy import Engine, StaticPool, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.sql.schema import MetaData


class SettingsProtocol(Protocol):
    """Protocol for settings with DATABASE_URL."""

    DATABASE_URL: str


def create_engine_from_settings(
    settings: SettingsProtocol,
    *,
    poolclass: type = StaticPool,
    pool_pre_ping: bool = True,
    echo: bool = False,
) -> Engine:
    """Create SQLAlchemy engine from settings instance.

    Args:
        settings: Settings instance with DATABASE_URL attribute.
        poolclass: Connection pool class (default: StaticPool for SQLite).
        pool_pre_ping: Enable connection health checks.
        echo: Enable SQL logging.

    Returns:
        Configured SQLAlchemy Engine.
    """
    return create_engine(
        settings.DATABASE_URL,
        poolclass=poolclass,
        pool_pre_ping=pool_pre_ping,
        echo=echo,
    )


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    """Create session factory bound to engine.

    Args:
        engine: SQLAlchemy engine.

    Returns:
        Session factory (sessionmaker).
    """
    return sessionmaker(autocommit=False, autoflush=False, bind=engine)


def create_get_db(
    session_factory: sessionmaker[Session],
) -> Callable[[], Generator[Session, None, None]]:
    """Create FastAPI dependency for getting database session.

    Args:
        session_factory: Session factory from create_session_factory().

    Returns:
        Callable that yields database sessions.
    """

    def get_db() -> Generator[Session, None, None]:
        db = session_factory()
        try:
            yield db
        finally:
            db.close()

    return get_db


def init_db(base_metadata: MetaData, engine: Engine) -> None:
    """Initialize database tables from metadata.

    Args:
        base_metadata: SQLAlchemy Base.metadata (e.g., Base.metadata).
        engine: SQLAlchemy engine.
    """
    base_metadata.create_all(bind=engine)


class Base(DeclarativeBase):
    """Base class for all database models.

    Services should subclass this for their models.
    """

    pass
