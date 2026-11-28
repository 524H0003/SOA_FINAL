"""User-auth test fixtures binding isolated SQLite memory DB and resetting rate limits."""

from __future__ import annotations

import sys

import pytest
from sqlalchemy.orm import Session
from test_utils.fixtures import apply_test_fixtures

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db, init_database
from app.helpers.rate_limiter import auth_rate_limiter
from app.main import app
from app.models.event_outbox import EventOutbox
from app.models.processed_event import ProcessedEvent
from app.models.session import UserSession
from app.models.user import User
from app.models.user_audit_log import UserAuditLog
from app.models.user_role import UserRole
from app.models.user_status import UserStatus
from app.schemas.user.create_user_request import CreateUserRequest
from app.services.security.security_service import SecurityService
from app.services.user.user_service import UserService

models = [
    UserRole,
    User,
    UserSession,
    UserAuditLog,
    EventOutbox,
    ProcessedEvent,
]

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


@pytest.fixture(autouse=True)
def reset_rate_limiter() -> None:
    """Clear auth rate-limiter buckets before each test."""
    auth_rate_limiter.reset()


@pytest.fixture
def registered_user(db_session: Session) -> User:
    """Create a CUSTOMER user for authentication and profile tests."""
    return UserService(db_session).register_customer(
        CreateUserRequest(
            email="customer@hotpot.vn",
            password="Password123",  # noqa: S106 - test fixture credential
            full_name="Demo Customer",
            phone="0901122334",
            date_of_birth=None,
        )
    )


@pytest.fixture
def admin_user(db_session: Session) -> User:
    """Create an active IT_ADMIN user for UC-004 and UC-005 tests."""
    user = User(
        email="itadmin@hotpot.vn",
        phone="0909999001",
        password_hash=SecurityService.hash_password("AdminPass123"),
        full_name="Primary IT Admin",
        role_name="IT_ADMIN",
        branch_id=None,
        status=UserStatus.ACTIVE,
        is_active=True,
        is_deleted=False,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user
