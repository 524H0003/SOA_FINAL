"""Context-managed FastAPI clients with reversible database overrides."""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Protocol

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_utils.database import MemoryDatabase


class GetDBProtocol(Protocol):
    """Protocol for database dependency callable."""

    def __call__(self) -> Iterator[Session]:
        """Return a database session iterator."""
        ...


@contextmanager
def service_client(
    app: FastAPI,
    get_db: GetDBProtocol,
    database: MemoryDatabase,
) -> Iterator[TestClient]:
    """Run real application startup/shutdown and restore existing overrides.

    The caller must also bind any startup/CLI database references to the test
    engine; dependency overrides only affect FastAPI request dependencies.
    """
    previous = app.dependency_overrides.copy()
    app.dependency_overrides[get_db] = database.get_db
    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(previous)
