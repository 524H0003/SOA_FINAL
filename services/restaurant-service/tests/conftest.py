"""Pytest configuration for Restaurant Service tests."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, StaticPool, create_engine
from sqlalchemy.orm import Session, sessionmaker
from test_utils.client import service_client
from test_utils.database import MemoryDatabase

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app


@pytest.fixture(scope="session")
def engine() -> Iterator[Engine]:
    """Create an in-memory SQLite database for testing."""
    engine = create_engine(
        "sqlite:///:memory:",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def db_session(engine: Engine) -> Iterator[Session]:
    """Create a new database session for each test."""
    connection = engine.connect()
    transaction = connection.begin()
    SessionLocal = sessionmaker(bind=connection, autocommit=False, autoflush=False)
    session = SessionLocal()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    """Provide an API client backed by an isolated in-memory database."""
    monkeypatch.setattr(settings, "DATABASE_URL", "sqlite:///:memory:")
    with MemoryDatabase(db_module.Base.metadata).lifespan() as memory:
        monkeypatch.setattr(db_module, "engine", memory.engine)
        monkeypatch.setattr(db_module, "SessionLocal", memory.session_factory)
        with service_client(app, get_db, memory) as test_client:
            yield test_client
