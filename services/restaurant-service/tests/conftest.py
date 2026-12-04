"""Pytest configuration and shared fixtures for Restaurant & Menu Service tests."""

import asyncio
import sys
from collections.abc import Generator
from decimal import Decimal

import httpx
import pytest
from app.clients.order_client import OrderClient
from app.clients.payment_client import PaymentClient
from app.core import database as db_module
from app.core.auth_guard import get_user_auth_client
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.branch import Branch
from app.models.category import Category
from app.models.customer_review import CustomerReview
from app.models.event_outbox import EventOutbox
from app.models.kitchen_station import KitchenStation
from app.models.menu_item import MenuItem
from app.models.menu_item_modifier import MenuItemModifier
from app.models.processed_event import ProcessedEvent
from app.models.restaurant import Restaurant
from app.models.service_call import ServiceCall
from app.models.table import Table
from app.models.table_operation import TableOperation
from app.models.table_session import TableSession
from app.models.tax_config import TaxConfig
from app.routers.branch import get_order_client
from app.routers.table_session import get_payment_client
from app.schemas.branch.branch_create_request import BranchCreateRequest
from app.schemas.category.category_create_request import CategoryCreateRequest
from app.schemas.menu_item.menu_item_create_request import MenuItemCreateRequest
from app.schemas.menu_item.menu_item_modifier_input import MenuItemModifierInput
from app.schemas.restaurant.restaurant_create_request import RestaurantCreateRequest
from app.schemas.table.table_create_request import TableCreateRequest
from app.services.branch.branch_service import BranchService
from app.services.category.category_service import CategoryService
from app.services.menu_item.menu_item_service import MenuItemService
from app.services.restaurant.restaurant_service import RestaurantService
from app.services.table.table_service import TableService
from sqlalchemy.orm import Session
from test_utils.fixtures import apply_test_fixtures
from tests.mock_service_state import MockServiceState

from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ROLE_BITMASKS

models = [
    Restaurant,
    Branch,
    Category,
    MenuItem,
    MenuItemModifier,
    TaxConfig,
    Table,
    TableSession,
    TableOperation,
    ServiceCall,
    CustomerReview,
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
def mock_peers() -> Generator[MockServiceState, None, None]:
    """Override Auth, Order, and Payment client dependencies with MockTransport peers."""
    state = MockServiceState()
    auth_http = httpx.AsyncClient(base_url="http://auth.test", transport=state.auth_transport())
    order_http = httpx.AsyncClient(base_url="http://order.test", transport=state.order_transport())
    payment_http = httpx.AsyncClient(
        base_url="http://payment.test",
        transport=state.payment_transport(),
    )

    app.dependency_overrides[get_user_auth_client] = lambda: UserAuthClient(
        base_url="http://auth.test",
        client=auth_http,
    )
    app.dependency_overrides[get_order_client] = lambda: OrderClient(
        base_url="http://order.test",
        client=order_http,
    )
    app.dependency_overrides[get_payment_client] = lambda: PaymentClient(
        base_url="http://payment.test",
        client=payment_http,
    )
    try:
        yield state
    finally:
        app.dependency_overrides.pop(get_user_auth_client, None)
        app.dependency_overrides.pop(get_order_client, None)
        app.dependency_overrides.pop(get_payment_client, None)
        asyncio.run(auth_http.aclose())
        asyncio.run(order_http.aclose())
        asyncio.run(payment_http.aclose())


@pytest.fixture
def seeded_env(db_session: Session, mock_peers: MockServiceState) -> dict[str, str]:
    """Seed baseline brand, two branches, category, dish, tables, and RBAC tokens."""
    rest = RestaurantService(db_session).create(
        RestaurantCreateRequest(
            name="Haidilao Test",
            description="Hotpot chain",
            image_key="restaurants/2026/01/haidilao.jpg",
        )
    )
    b1 = BranchService(db_session).create(
        BranchCreateRequest(
            restaurant_id=rest.id,
            name="Branch D1",
            address="123 Nguyen Hue",
            phone="02838220001",
            is_serving=True,
        )
    )
    b2 = BranchService(db_session).create(
        BranchCreateRequest(
            restaurant_id=rest.id,
            name="Branch D7",
            address="456 Nguyen Van Linh",
            phone="02838220002",
            is_serving=True,
        )
    )
    cat = CategoryService(db_session).create(
        CategoryCreateRequest(restaurant_id=rest.id, name="Broths", display_order=1)
    )
    item = MenuItemService(db_session).create(
        MenuItemCreateRequest(
            category_id=cat.id,
            name="Mala Broth",
            description="Spicy broth",
            station=KitchenStation.HOT_POT,
            price=Decimal("180000.00"),
            prep_time_minutes=10,
            image_key="menu_items/2026/01/mala-broth.jpg",
            recipe_steps=["Boil stock", "Add mala"],
            modifiers=[
                MenuItemModifierInput(
                    name="Large",
                    quantity_factor=Decimal("1.50"),
                    price_delta=Decimal("30000.00"),
                )
            ],
        )
    )
    tbl_svc = TableService(db_session)
    t1 = tbl_svc.create(
        TableCreateRequest(branch_id=b1.id, table_number="T01", area_name="Main Hall", capacity=4)
    )
    t2 = tbl_svc.create(
        TableCreateRequest(branch_id=b1.id, table_number="T02", area_name="Main Hall", capacity=4)
    )
    t3 = tbl_svc.create(
        TableCreateRequest(branch_id=b2.id, table_number="B2-T01", area_name="Patio", capacity=6)
    )

    mock_peers.register_token(
        "it_admin",
        role_name="IT_ADMIN",
        permissions_bitmask=ROLE_BITMASKS["IT_ADMIN"],
        branch_id=None,
        sub="admin-1",
    )
    mock_peers.register_token(
        "manager_b1",
        role_name="MANAGER",
        permissions_bitmask=ROLE_BITMASKS["MANAGER"],
        branch_id=b1.id,
        sub="mgr-b1",
    )
    mock_peers.register_token(
        "waiter_b1",
        role_name="WAITER_CASHIER",
        permissions_bitmask=ROLE_BITMASKS["WAITER_CASHIER"],
        branch_id=b1.id,
        sub="waiter-b1",
    )
    mock_peers.register_token(
        "waiter_b2",
        role_name="WAITER_CASHIER",
        permissions_bitmask=ROLE_BITMASKS["WAITER_CASHIER"],
        branch_id=b2.id,
        sub="waiter-b2",
    )
    mock_peers.register_token(
        "customer",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
        sub="cust-1",
    )

    return {
        "restaurant_id": rest.id,
        "branch_1_id": b1.id,
        "branch_2_id": b2.id,
        "category_id": cat.id,
        "item_id": item.id,
        "table_1_id": t1.id,
        "table_2_id": t2.id,
        "table_b2_id": t3.id,
    }
