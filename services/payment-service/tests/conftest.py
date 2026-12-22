"""Pytest fixtures for Payment & Tip Pool Service."""

import asyncio
import sys
from collections.abc import Generator

import httpx
import pytest
from shared.clients.user_auth_client import UserAuthClient
from test_utils.fixtures import apply_test_fixtures

from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.order_client import OrderClient, get_order_client
from app.clients.promotion_client import PromotionClient, get_promotion_client
from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core import database as db_module
from app.core.auth_guard import get_user_auth_client
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.event_outbox import EventOutbox
from app.models.payment_attempt import PaymentAttempt
from app.models.payment_gateway_config import PaymentGatewayConfig
from app.models.payment_result import PaymentResult
from app.models.processed_event import ProcessedEvent
from app.models.receipt import Receipt
from app.models.session_settlement import SessionSettlement
from app.models.tip_record import TipRecord
from tests.mock_peer_state import MockPeerState

models = [
    PaymentGatewayConfig,
    SessionSettlement,
    PaymentAttempt,
    PaymentResult,
    TipRecord,
    Receipt,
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
def peer_state(monkeypatch: pytest.MonkeyPatch) -> Generator[MockPeerState, None, None]:
    """Configure test SePay settings and override all peer BaseClients."""
    monkeypatch.setattr(settings, "SEPAY_WEBHOOK_API_KEY", "test_sepay_secret")
    monkeypatch.setattr(settings, "SEPAY_BANK_CODE", "MB")
    monkeypatch.setattr(settings, "SEPAY_ACCOUNT_NUMBER", "0123456789")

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
    rest_http = httpx.AsyncClient(
        base_url="http://restaurant.test",
        transport=httpx.MockTransport(state.restaurant_handler),
    )
    inv_http = httpx.AsyncClient(
        base_url="http://inventory.test",
        transport=httpx.MockTransport(state.inventory_handler),
    )
    promo_http = httpx.AsyncClient(
        base_url="http://promotion.test",
        transport=httpx.MockTransport(state.promotion_handler),
    )

    app.dependency_overrides[get_user_auth_client] = lambda: UserAuthClient(
        base_url="http://auth.test",
        client=auth_http,
    )
    app.dependency_overrides[get_order_client] = lambda: OrderClient(
        base_url="http://order.test",
        client=order_http,
    )
    app.dependency_overrides[get_restaurant_client] = lambda: RestaurantClient(
        base_url="http://restaurant.test",
        client=rest_http,
    )
    app.dependency_overrides[get_inventory_client] = lambda: InventoryClient(
        base_url="http://inventory.test",
        client=inv_http,
    )
    app.dependency_overrides[get_promotion_client] = lambda: PromotionClient(
        base_url="http://promotion.test",
        client=promo_http,
    )
    try:
        yield state
    finally:
        for dep in (
            get_user_auth_client,
            get_order_client,
            get_restaurant_client,
            get_inventory_client,
            get_promotion_client,
        ):
            app.dependency_overrides.pop(dep, None)
        for http_client in (auth_http, order_http, rest_http, inv_http, promo_http):
            asyncio.run(http_client.aclose())
