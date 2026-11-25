"""Payment service fixtures; only this service knows its models and startup hooks."""

from __future__ import annotations

from collections.abc import Iterator
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_utils.client import service_client
from test_utils.database import MemoryDatabase

if TYPE_CHECKING:
    from app.models.payment import Payment

@pytest.fixture
def database(monkeypatch: pytest.MonkeyPatch) -> Iterator[MemoryDatabase]:
    """Bind requests, application startup and seed CLI to the same memory DB."""
    from app.core.config import settings

    monkeypatch.setattr(settings, "DATABASE_URL", "sqlite:///:memory:")
    from app.core import database as db_module
    from app.models.payment import Payment
    from app.models.payment_method import PaymentMethod
    from app.models.payment_status import PaymentStatus

    # Register models before creating tables.
    _ = (Payment, PaymentMethod, PaymentStatus)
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
def sample_payment(db_session: Session) -> Payment:
    """Create a sample payment for testing."""
    from app.models.payment import Payment
    from app.models.payment_method import PaymentMethod
    from app.models.payment_status import PaymentStatus
    from decimal import Decimal

    payment = Payment(
        order_id="order-123",
        amount=Decimal("150000"),
        method=PaymentMethod.CARD,
        transaction_id="txn_abc123",
        status=PaymentStatus.PENDING,
    )
    db_session.add(payment)
    db_session.commit()
    db_session.refresh(payment)
    return payment