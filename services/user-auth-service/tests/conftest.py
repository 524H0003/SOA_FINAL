"""User-auth fixtures; only this service knows its models and startup hooks."""

from __future__ import annotations

from collections.abc import Iterator
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_utils.client import service_client
from test_utils.database import MemoryDatabase

if TYPE_CHECKING:
    from app.models.user import User


@pytest.fixture
def database(monkeypatch: pytest.MonkeyPatch) -> Iterator[MemoryDatabase]:
    """Bind requests, application startup and seed CLI to the same memory DB."""
    from app.core.config import settings

    monkeypatch.setattr(settings, "DATABASE_URL", "sqlite:///:memory:")
    from app.core import database as db_module
    from app.models.address import Address
    from app.models.user import User
    from app.models.user_role import UserRole

    # Register both sides of the SQLAlchemy relationship before creating tables.
    _ = (Address, User, UserRole)
    with MemoryDatabase(db_module.Base.metadata).lifespan() as memory:
        monkeypatch.setattr(db_module, "engine", memory.engine)
        monkeypatch.setattr(db_module, "SessionLocal", memory.session_factory)
        yield memory


@pytest.fixture
def db_session(database: MemoryDatabase) -> Iterator[Session]:
    """Provide a fresh session, closed before the engine is disposed."""
    with database.session_factory() as session:
        yield session


@pytest.fixture
def client(database: MemoryDatabase) -> Iterator[TestClient]:
    """Create a clean cookie jar and execute the application's real lifespan."""
    from app.core.database import get_db
    from app.main import app

    with service_client(app, get_db, database) as test_client:
        yield test_client


@pytest.fixture
def registered_user(db_session: Session) -> User:
    """Create a real user for login and JWT lookup tests, without global seeds."""
    from app.schemas.users import CreateUserRequest
    from app.services.UserService import UserService

    return UserService(db_session).create(
        CreateUserRequest(
            email="admin@restaurant.com",
            password="adminpassword",
            name="Test Admin",
            phone="0901122334",
            date_of_birth=None,
            address=None,
        )
    )
