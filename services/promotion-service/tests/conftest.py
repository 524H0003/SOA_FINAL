"""Promotion service fixtures; only this service knows its models and startup hooks."""

from __future__ import annotations

from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_utils.client import service_client
from test_utils.database import MemoryDatabase

from app.core import database as db_module
from app.core.config import settings
from app.core.database import get_db
from app.main import app
from app.models.campaign import Campaign
from app.models.campaign_status import CampaignStatus
from app.models.promotion import Promotion
from app.models.voucher import Voucher
from app.models.voucher_hold import VoucherHold
from app.schemas.campaign.campaign_schemas import CampaignCreateRequest
from app.schemas.voucher.voucher_create_request import VoucherCreateRequest
from app.services.campaign.campaign_service import CampaignService
from app.services.voucher.voucher_service import VoucherService


@pytest.fixture
def database(monkeypatch: pytest.MonkeyPatch) -> Iterator[MemoryDatabase]:
    """Bind requests, application startup and seed CLI to the same memory DB."""
    monkeypatch.setattr(settings, "DATABASE_URL", "sqlite:///:memory:")

    # Register both sides of the SQLAlchemy relationship before creating tables.
    _ = (Campaign, Voucher, VoucherHold, Promotion)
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
    with service_client(app, get_db, database) as test_client:
        yield test_client


@pytest.fixture
def sample_campaign(db_session: Session) -> Campaign:
    """Create a sample campaign for testing."""
    now = datetime.now(UTC)
    campaign = CampaignService(db_session).create_campaign(
        CampaignCreateRequest(
            code="TEST2024",
            name="Test Campaign 2024",
            description="Test campaign for unit tests",
            discount_type="percentage",
            discount_value=20,
            min_order_amount=100000,
            max_discount_amount=50000,
            usage_limit=1000,
            priority=10,
            valid_from=now - timedelta(days=1),
            valid_until=now + timedelta(days=30),
        )
    )
    # Activate the campaign for testing
    campaign.status = CampaignStatus.ACTIVE
    db_session.commit()
    db_session.refresh(campaign)
    return campaign


@pytest.fixture
def sample_voucher(db_session: Session, sample_campaign: Campaign) -> Voucher:
    """Create a sample voucher for testing."""
    now = datetime.now(UTC)
    return VoucherService(db_session).create_voucher(
        VoucherCreateRequest(
            campaign_id=sample_campaign.id,
            code="VOUCHER001",
            name="Test Voucher 1",
            description="Test voucher for unit tests",
            discount_type="percentage",
            discount_value=20,
            min_order_amount=100000,
            max_discount_amount=50000,
            usage_limit=100,
            valid_from=now - timedelta(days=1),
            valid_until=now + timedelta(days=30),
        )
    )
