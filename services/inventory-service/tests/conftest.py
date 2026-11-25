"""Inventory service fixtures; only this service knows its models and startup hooks."""

from collections.abc import Iterator
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from test_utils.client import service_client
from test_utils.database import MemoryDatabase

if TYPE_CHECKING:
    pass


@pytest.fixture
def database(monkeypatch: pytest.MonkeyPatch) -> Iterator[MemoryDatabase]:
    """Bind requests, application startup and seed CLI to the same memory DB."""
    from app.core.config import settings

    monkeypatch.setattr(settings, "DATABASE_URL", "sqlite:///:memory:")
    from app.core import database as db_module
    from app.models.hold import Hold
    from app.models.ingredient import Ingredient
    from app.models.inventory import Inventory
    from app.models.inventory_ledger import InventoryLedger
    from app.models.recipe import Recipe
    from app.models.stock_adjustment import StockAdjustment
    from app.models.stock_issue import StockIssue
    from app.models.stock_receipt import StockReceipt
    from app.models.stocktake import Stocktake
    from app.models.warehouse import Warehouse

    # Register both sides of the SQLAlchemy relationship before creating tables.
    _ = (
        Warehouse,
        Ingredient,
        Inventory,
        Recipe,
        StockReceipt,
        StockIssue,
        Stocktake,
        StockAdjustment,
        InventoryLedger,
        Hold,
    )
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
