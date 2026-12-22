"""Regression tests for generic database, client lifecycle, and fixture helpers."""

from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from types import ModuleType
from typing import NoReturn

import pytest
from fastapi import Depends, FastAPI
from fastapi_controllers import create_router, get, router
from sqlalchemy import MetaData, inspect
from sqlalchemy.orm import Session
from test_utils.client import service_client
from test_utils.database import MemoryDatabase
from test_utils.fixtures import apply_test_fixtures, create_test_fixtures


def unavailable_db() -> NoReturn:
    """Fail if a request escapes the test database override."""
    raise AssertionError("The real database dependency must not run")


_unavailable_db_dependency = Depends(unavailable_db)


@dataclass
class DummySettings:
    """Minimal settings fixture target for monkeypatching."""

    DATABASE_URL: str = "postgresql://prod:prod@db:5432/prod"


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


@pytest.mark.unit
def test_database_sessions_and_disposal() -> None:
    """Test that database sessions are created and disposed correctly."""
    memory = MemoryDatabase(MetaData())
    with memory.lifespan():
        with memory.session_factory() as session:
            assert inspect(session.connection()).get_table_names() == []
        old_pool = memory.engine.pool
    assert memory.engine.pool is not old_pool


@pytest.mark.unit
def test_database_disposed_on_failure() -> None:
    """Test that database is disposed on failure."""
    memory = MemoryDatabase(MetaData())
    old_pool = memory.engine.pool
    with pytest.raises(RuntimeError, match="test failure"):
        with memory.lifespan():
            raise RuntimeError("test failure")
    assert memory.engine.pool is not old_pool


@pytest.mark.unit
def test_independent_memory_engines() -> None:
    """Test that independent memory engines are created."""
    with MemoryDatabase(MetaData()).lifespan() as first:
        with MemoryDatabase(MetaData()).lifespan() as second:
            assert first.engine is not second.engine
            assert first.engine.pool is not second.engine.pool


@pytest.mark.integration
@pytest.mark.parametrize("fail_inside_client", [False, True])
def test_client_lifespan_and_override_cleanup(fail_inside_client: bool) -> None:
    """Test client lifespan and override cleanup."""
    events: list[str] = []

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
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


@pytest.mark.integration
def test_overrides_restored_when_startup_fails() -> None:
    """Test that overrides are restored when startup fails."""
    fail_startup = True

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if fail_startup:
            raise RuntimeError("startup failure")
        yield

    app = FastAPI(lifespan=lifespan)
    with MemoryDatabase(MetaData()).lifespan() as memory:
        with pytest.raises(RuntimeError, match="startup failure"):
            with service_client(app, unavailable_db, memory):
                pytest.fail("Startup must fail")
    assert app.dependency_overrides == {}


@pytest.mark.unit
def test_create_and_apply_test_fixtures(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify create_test_fixtures and apply_test_fixtures patch DB module and run init hook."""
    app = FastAPI()
    app.include_router(create_router(ProbeController))
    settings = DummySettings()
    fake_db_module = ModuleType("fake_db_module")
    fake_db_module.__dict__["engine"] = None
    fake_db_module.__dict__["SessionLocal"] = None
    init_calls: list[bool] = []

    def stub_get_db() -> Iterator[Session]:
        yield from unavailable_db()

    target_module = ModuleType("fake_conftest")
    apply_test_fixtures(
        app=app,
        get_db=stub_get_db,
        settings=settings,
        models=[DummySettings],
        base_metadata=MetaData(),
        target_module=target_module,
        db_module=fake_db_module,
        init_database=lambda: init_calls.append(True),
    )

    assert hasattr(target_module, "database")
    assert hasattr(target_module, "db_session")
    assert hasattr(target_module, "client")

    fixtures = create_test_fixtures(
        app=app,
        get_db=unavailable_db,
        settings=settings,
        models=[],
        base_metadata=MetaData(),
        db_module=fake_db_module,
        init_database=lambda: init_calls.append(True),
    )

    db_fixture = fixtures["database"]
    session_fixture = fixtures["db_session"]
    client_fixture = fixtures["client"]
    assert callable(db_fixture)
    assert callable(session_fixture)
    assert callable(client_fixture)

    raw_db_fn = getattr(db_fixture, "__wrapped__", None)
    raw_session_fn = getattr(session_fixture, "__wrapped__", None)
    raw_client_fn = getattr(client_fixture, "__wrapped__", None)
    assert callable(raw_db_fn)
    assert callable(raw_session_fn)
    assert callable(raw_client_fn)

    db_gen = raw_db_fn(monkeypatch)
    memory = next(db_gen)
    assert isinstance(memory, MemoryDatabase)
    assert settings.DATABASE_URL == "sqlite:///:memory:"
    assert fake_db_module.__dict__["engine"] is memory.engine
    assert init_calls == [True]

    sess_gen = raw_session_fn(memory)
    session = next(sess_gen)
    assert isinstance(session, Session)
    with pytest.raises(StopIteration):
        next(sess_gen)

    client_gen = raw_client_fn(memory)
    test_client = next(client_gen)
    assert test_client.get("/probe").json() == {"connected": True}
    with pytest.raises(StopIteration):
        next(client_gen)

    with pytest.raises(StopIteration):
        next(db_gen)
