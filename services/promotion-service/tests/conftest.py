"""Pytest fixtures for Promotion & Reporting Facade Service."""

import asyncio
import sys
from collections.abc import Generator

import httpx
import pytest
from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.order_client import OrderClient, get_order_client
from app.clients.payment_client import PaymentClient, get_payment_client
from app.core import database as db_module
from app.core.auth_guard import get_user_auth_client
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.campaign import Campaign
from app.models.event_outbox import EventOutbox
from app.models.processed_event import ProcessedEvent
from app.models.voucher_hold import VoucherHold
from app.models.voucher_usage import VoucherUsage
from test_utils.fixtures import apply_test_fixtures
from tests.mock_peer_state import MockPeerState

from shared.clients.user_auth_client import UserAuthClient

models = [
    Campaign,
    VoucherHold,
    VoucherUsage,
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
)


@pytest.fixture(autouse=True)
def peer_state() -> Generator[MockPeerState, None, None]:
    """Override Auth, Order, Inventory, and Payment BaseClients with in-memory transports."""
    state = MockPeerState()
    state.seed_defaults()
    auth_http = httpx.AsyncClient(
        base_url="http://auth.test",
        transport=httpx.MockTransport(state.auth_handler),
    )
    order_http = httpx.AsyncClient(
        base_url="http://order.test",
        transport=httpx.MockTransport(state.order_handler),
    )
    inv_http = httpx.AsyncClient(
        base_url="http://inventory.test",
        transport=httpx.MockTransport(state.inventory_handler),
    )
    pay_http = httpx.AsyncClient(
        base_url="http://payment.test",
        transport=httpx.MockTransport(state.payment_handler),
    )

    app.dependency_overrides[get_user_auth_client] = lambda: UserAuthClient(
        base_url="http://auth.test",
        client=auth_http,
    )
    app.dependency_overrides[get_order_client] = lambda: OrderClient(
        base_url="http://order.test",
        client=order_http,
    )
    app.dependency_overrides[get_inventory_client] = lambda: InventoryClient(
        base_url="http://inventory.test",
        client=inv_http,
    )
    app.dependency_overrides[get_payment_client] = lambda: PaymentClient(
        base_url="http://payment.test",
        client=pay_http,
    )
    try:
        yield state
    finally:
        for dep in (
            get_user_auth_client,
            get_order_client,
            get_inventory_client,
            get_payment_client,
        ):
            app.dependency_overrides.pop(dep, None)
        for http_client in (auth_http, order_http, inv_http, pay_http):
            asyncio.run(http_client.aclose())
