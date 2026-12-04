"""Pytest configuration and shared fixtures for Order & KDS Service tests."""

import asyncio
import sys
from collections.abc import Generator
from decimal import Decimal

import httpx
import pytest
from app.clients.inventory_client import InventoryClient, get_inventory_client
from app.clients.payment_client import PaymentClient, get_payment_client
from app.clients.promotion_client import PromotionClient, get_promotion_client
from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core import database as db_module
from app.core.auth_guard import get_user_auth_client
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.event_outbox import EventOutbox
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.processed_event import ProcessedEvent
from app.models.quote import Quote
from test_utils.fixtures import apply_test_fixtures
from tests.mock_peer_state import MockPeerState

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ROLE_BITMASKS

models = [
    Order,
    OrderItem,
    Quote,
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


@pytest.fixture
def mock_peers() -> Generator[MockPeerState, None, None]:
    """Override Auth, Restaurant, Inventory, Payment, and Promotion peer clients."""
    state = MockPeerState()
    auth_http = httpx.AsyncClient(base_url="http://auth.test", transport=state.auth_transport())
    rest_http = httpx.AsyncClient(
        base_url="http://restaurant.test",
        transport=state.restaurant_transport(),
    )
    inv_http = httpx.AsyncClient(
        base_url="http://inventory.test",
        transport=state.inventory_transport(),
    )
    pay_http = httpx.AsyncClient(
        base_url="http://payment.test",
        transport=state.payment_transport(),
    )
    promo_http = httpx.AsyncClient(
        base_url="http://promotion.test",
        transport=state.promotion_transport(),
    )

    app.dependency_overrides[get_user_auth_client] = lambda: UserAuthClient(
        base_url="http://auth.test",
        client=auth_http,
    )
    app.dependency_overrides[get_restaurant_client] = lambda: RestaurantClient(
        base_url="http://restaurant.test",
        client=rest_http,
    )
    app.dependency_overrides[get_inventory_client] = lambda: InventoryClient(
        base_url="http://inventory.test",
        client=inv_http,
    )
    app.dependency_overrides[get_payment_client] = lambda: PaymentClient(
        base_url="http://payment.test",
        client=pay_http,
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
            get_restaurant_client,
            get_inventory_client,
            get_payment_client,
            get_promotion_client,
        ):
            app.dependency_overrides.pop(dep, None)
        for http_client in (auth_http, rest_http, inv_http, pay_http, promo_http):
            asyncio.run(http_client.aclose())


@pytest.fixture
def seeded_peers(mock_peers: MockPeerState) -> MockPeerState:
    """Populate standard QR sessions, dishes, VAT rates, vouchers, and RBAC tokens."""
    mock_peers.sessions_by_qr["qr_s1"] = {
        "id": "ses-1",
        "table_id": "tbl-1",
        "branch_id": "branch-1",
        "qr_token": "qr_s1",
        "status": "OPEN",
    }
    mock_peers.sessions_by_qr["qr_s2"] = {
        "id": "ses-2",
        "table_id": "tbl-2",
        "branch_id": "branch-2",
        "qr_token": "qr_s2",
        "status": "OPEN",
    }
    mock_peers.menu_items["dish-mala"] = {
        "id": "dish-mala",
        "name": "Sichuan Mala Broth",
        "station": "HOT_POT",
        "price": "180000.00",
        "state": "AVAILABLE",
        "is_available": True,
        "modifiers": [
            {
                "name": "Large Pot",
                "quantity_factor": "1.50",
                "price_delta": "40000.00",
                "is_active": True,
            }
        ],
    }
    mock_peers.menu_items["dish-tea"] = {
        "id": "dish-tea",
        "name": "Iced Plum Tea",
        "station": "BAR",
        "price": "35000.00",
        "state": "AVAILABLE",
        "is_available": True,
        "modifiers": [],
    }
    mock_peers.menu_items["dish-soldout"] = {
        "id": "dish-soldout",
        "name": "Wagyu Ribeye",
        "station": "COLD_PREP",
        "price": "450000.00",
        "state": "UNAVAILABLE",
        "is_available": False,
        "modifiers": [],
    }
    mock_peers.tax_rates["branch-1"] = Decimal("0.0800")
    mock_peers.vouchers["SAVE20"] = Decimal("20000.00")

    mock_peers.register_token(
        "waiter_b1",
        role_name="WAITER_CASHIER",
        permissions_bitmask=ROLE_BITMASKS["WAITER_CASHIER"],
        branch_id="branch-1",
        sub="waiter-1",
    )
    mock_peers.register_token(
        "waiter_b2",
        role_name="WAITER_CASHIER",
        permissions_bitmask=ROLE_BITMASKS["WAITER_CASHIER"],
        branch_id="branch-2",
        sub="waiter-2",
    )
    mock_peers.register_token(
        "kds_b1",
        role_name="KITCHEN_KDS",
        permissions_bitmask=ROLE_BITMASKS["KITCHEN_KDS"],
        branch_id="branch-1",
        sub="kds-1",
    )
    mock_peers.register_token(
        "kds_b2",
        role_name="KITCHEN_KDS",
        permissions_bitmask=ROLE_BITMASKS["KITCHEN_KDS"],
        branch_id="branch-2",
        sub="kds-2",
    )
    mock_peers.register_token(
        "customer_1",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
        sub="cust-1",
    )
    mock_peers.register_token(
        "customer_2",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
        sub="cust-2",
    )
    return mock_peers
