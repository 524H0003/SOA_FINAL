"""Regression tests for generic database and client lifecycle helpers."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import NoReturn

import pytest
from fastapi import Depends, FastAPI
from fastapi_controllers import create_router, get, router
from sqlalchemy import MetaData, inspect
from sqlalchemy.orm import Session

from test_utils.client import service_client
from test_utils.database import MemoryDatabase


def unavailable_db() -> NoReturn:
    """Fail if a request escapes the test database override."""
    raise AssertionError("The real database dependency must not run")


# Module-level dependency to avoid B008 warning
_unavailable_db_dependency = Depends(unavailable_db)


@router(prefix="/probe")
class ProbeController:
    """Exercise the override from a TestClient worker thread."""

    def __init__(self, db: Session = _unavailable_db_dependency) -> None:
        """Initialize the controller with a database session."""
        self.db = db

    @get("")
    def probe(self) -> dict[str, bool]:
        """Return connection status."""
        return {"connected": bool(self.db.connection())}


def test_database_sessions_and_disposal() -> None:
    """Test that database sessions are created and disposed correctly."""
    memory = MemoryDatabase(MetaData())
    with memory.lifespan():
        with memory.session_factory() as session:
            assert inspect(session.connection()).get_table_names() == []
        old_pool = memory.engine.pool
    assert memory.engine.pool is not old_pool


def test_database_disposed_on_failure() -> None:
    """Test that database is disposed on failure."""
    memory = MemoryDatabase(MetaData())
    old_pool = memory.engine.pool
    with pytest.raises(RuntimeError, match="test failure"):
        with memory.lifespan():
            raise RuntimeError("test failure")
    assert memory.engine.pool is not old_pool


def test_independent_memory_engines() -> None:
    """Test that independent memory engines are created."""
    with MemoryDatabase(MetaData()).lifespan() as first:
        with MemoryDatabase(MetaData()).lifespan() as second:
            assert first.engine is not second.engine
            assert first.engine.pool is not second.engine.pool


@pytest.mark.parametrize("fail_inside_client", [False, True])
def test_client_lifespan_and_override_cleanup(fail_inside_client: bool) -> None:
    """Test client lifespan and override cleanup."""
    events: list[str] = []

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        events.append("startup")
        yield
        events.append("shutdown")

    app = FastAPI(lifespan=lifespan)
    app.include_router(create_router(ProbeController))
    app.dependency_overrides[unavailable_db] = unavailable_db
    previous = app.dependency_overrides.copy()
    with MemoryDatabase(MetaData()).lifespan() as memory:
        try:
            with service_client(app, unavailable_db, memory) as client:
                assert events == ["startup"]
                assert client.get("/probe").json() == {"connected": True}
                client.cookies.set("session", "old")
                if fail_inside_client:
                    raise RuntimeError("test failure")
        except RuntimeError as exc:
            assert fail_inside_client
            assert str(exc) == "test failure"
        assert app.dependency_overrides == previous
        assert events == ["startup", "shutdown"]
        with service_client(app, unavailable_db, memory) as next_client:
            assert not next_client.cookies
    assert app.dependency_overrides == previous


def test_overrides_restored_when_startup_fails() -> None:
    """Test that overrides are restored when startup fails."""
    fail_startup: bool = True

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        if fail_startup:
            raise RuntimeError("startup failure")
        yield

    app = FastAPI(lifespan=lifespan)
    with MemoryDatabase(MetaData()).lifespan() as memory:
        with pytest.raises(RuntimeError, match="startup failure"):
            with service_client(app, unavailable_db, memory):
                pytest.fail("Startup must fail")
    assert app.dependency_overrides == {}
