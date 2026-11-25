"""Payment service fixtures; only this service knows its models and startup hooks."""

from __future__ import annotations

import sys
from decimal import Decimal

import pytest
from sqlalchemy.orm import Session
from test_utils.fixtures import apply_test_fixtures

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.payment import Payment
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus

models = [
    Payment,
    PaymentMethod,
    PaymentStatus,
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
)


@pytest.fixture
def sample_payment(db_session: Session) -> Payment:
    """Create a sample payment for testing."""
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
