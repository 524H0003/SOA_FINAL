"""User-auth fixtures; only this service knows its models and startup hooks."""

from __future__ import annotations

import sys

import pytest
from sqlalchemy.orm import Session
from test_utils.fixtures import apply_test_fixtures

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db, init_database
from app.main import app
from app.models.user import User
from app.models.user_role import UserRole
from app.schemas.user.create_user_request import CreateUserRequest
from app.services.user.UserService import UserService

models = [
    User,
    UserRole,
]

# Apply shared fixtures to this module
apply_test_fixtures(
    app=app,
    get_db=get_db,
    settings=settings,
    models=models,
    base_metadata=Base.metadata,
    target_module=sys.modules[__name__],
    db_module=db_module,
    init_database=init_database,
)


@pytest.fixture
def registered_user(db_session: Session) -> User:
    """Create a real user for login and JWT lookup tests, without global seeds."""
    return UserService(db_session).create(
        CreateUserRequest(
            email="admin@restaurant.com",
            password="adminpassword",  # noqa: S106 - test fixture credential
            name="Test Admin",
            phone="0901122334",
            date_of_birth=None,
        )
    )
