"""Context-managed FastAPI clients with reversible database overrides."""

from collections.abc import Callable, Iterator
from contextlib import contextmanager

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from test_utils.database import MemoryDatabase


@contextmanager
def service_client(
    app: FastAPI,
    get_db: Callable[..., Iterator[Session]],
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
