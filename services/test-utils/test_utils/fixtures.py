"""Shared test fixtures generator for all services."""

import sys
from collections.abc import Callable, Iterator, Sequence
from types import ModuleType

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from sqlalchemy.sql.schema import MetaData
from test_utils.client import service_client
from test_utils.database import MemoryDatabase


def create_test_fixtures(
    app: FastAPI,
    get_db: Callable[[], Iterator[Session]],
    settings: object,
    models: Sequence[type[object]],
    base_metadata: MetaData,
    db_module: ModuleType | None = None,
    init_database: Callable[[], None] | None = None,
) -> dict[str, object]:
    """Create standard test fixtures for a service.

    Args:
        app: FastAPI application instance.
        get_db: Database dependency callable (e.g., app.core.database.get_db).
        settings: Settings instance (will be patched with test DATABASE_URL).
        models: List of SQLAlchemy model classes to register.
        base_metadata: SQLAlchemy Base.metadata for schema creation.
        db_module: The module containing engine and SessionLocal to patch.
                   If None, attempts to infer from get_db.__module__.
        init_database: Optional callable to initialize database after tables are created
                       (e.g., app.core.database.init_database for seeding).

    Returns:
        Dictionary with fixture functions: database, db_session, client.
    """

    @pytest.fixture
    def database(monkeypatch: pytest.MonkeyPatch) -> Iterator[MemoryDatabase]:
        """Bind requests, application startup and seed CLI to the same memory DB."""
        monkeypatch.setattr(settings, "DATABASE_URL", "sqlite:///:memory:")

        # Register models before creating tables
        _ = tuple(models)

        with MemoryDatabase(base_metadata).lifespan() as memory:
            # Patch the database module's engine and SessionLocal
            target_module = db_module
            if target_module is None:
                get_db_module = get_db.__module__
                if get_db_module in sys.modules:
                    target_module = sys.modules[get_db_module]

            if target_module is not None:
                monkeypatch.setattr(target_module, "engine", memory.engine)
                monkeypatch.setattr(target_module, "SessionLocal", memory.session_factory)

            # Run service-specific database initialization (e.g., seeding)
            if init_database is not None:
                init_database()

            yield memory

    @pytest.fixture
    def db_session(database: MemoryDatabase) -> Iterator[Session]:
        """Provide a fresh session, closed before the engine is disposed."""
        with database.session_factory() as session:
            yield session

    @pytest.fixture
    def client(database: MemoryDatabase) -> Iterator[TestClient]:
        """Create a clean cookie jar and execute the application's real lifespan."""
        with service_client(app, get_db, database) as test_client:
            yield test_client

    return {
        "database": database,
        "db_session": db_session,
        "client": client,
    }


def apply_test_fixtures(
    app: FastAPI,
    get_db: Callable[[], Iterator[Session]],
    settings: object,
    models: Sequence[type[object]],
    base_metadata: MetaData,
    target_module: ModuleType,
    db_module: ModuleType | None = None,
    init_database: Callable[[], None] | None = None,
) -> None:
    """Apply test fixtures to a target module (typically conftest.py).

    This dynamically adds the fixture functions to the target module.

    Args:
        app: FastAPI application instance.
        get_db: Database dependency callable.
        settings: Settings instance.
        models: List of SQLAlchemy model classes.
        base_metadata: SQLAlchemy Base.metadata.
        target_module: Module to add fixtures to (e.g., sys.modules[__name__]).
        db_module: The module containing engine and SessionLocal to patch.
        init_database: Optional callable to initialize database after tables are created.
    """
    fixtures = create_test_fixtures(
        app, get_db, settings, models, base_metadata, db_module, init_database
    )

    for name, fixture_func in fixtures.items():
        setattr(target_module, name, fixture_func)
