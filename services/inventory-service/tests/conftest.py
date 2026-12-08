"""Pytest configuration and shared fixtures for Inventory & Procurement Service tests."""

import asyncio
import sys
from collections.abc import Generator
from datetime import date, timedelta
from decimal import Decimal
from uuid import uuid4

import httpx
import pytest
from shared.clients.user_auth_client import UserAuthClient
from shared.security.bitmask import ROLE_BITMASKS
from sqlalchemy.orm import Session
from test_utils.fixtures import apply_test_fixtures

from app.clients.payment_client import PaymentClient, get_payment_client
from app.clients.restaurant_client import RestaurantClient, get_restaurant_client
from app.core import database as db_module
from app.core.auth_guard import get_user_auth_client
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.event_outbox import EventOutbox
from app.models.ingredient import Ingredient
from app.models.ingredient_price_history import IngredientPriceHistory
from app.models.label_template_config import LabelTemplateConfig
from app.models.prep_template import PrepTemplate
from app.models.processed_event import ProcessedEvent
from app.models.purchase_order import PurchaseOrder
from app.models.purchase_order_line import PurchaseOrderLine
from app.models.recipe import Recipe
from app.models.recipe_item import RecipeItem
from app.models.shelf_life_label import ShelfLifeLabel
from app.models.shelf_life_rule import ShelfLifeRule
from app.models.stock import Stock
from app.models.stock_adjustment import StockAdjustment
from app.models.stock_hold import StockHold
from app.models.stock_issue import StockIssue
from app.models.daily_stock_availability import DailyStockAvailability
from app.models.shrinkage_reset_audit_log import ShrinkageResetAuditLog
from app.models.stock_ledger import StockLedger
from app.models.stock_receipt import StockReceipt
from app.models.stock_receipt_line import StockReceiptLine
from app.models.stocktake import Stocktake
from app.models.supplier import Supplier
from app.models.supplier_ingredient_sku import SupplierIngredientSku
from app.models.warehouse import Warehouse
from app.models.warehouse_type import WarehouseType
from app.models.waste_disposal import WasteDisposal
from app.schemas.ingredient.ingredient_create_request import IngredientCreateRequest
from app.schemas.stock.stock_transfer_create_request import (
    StockTransferCreateRequest,
    StockTransferLineCreateRequest,
)
from app.services.ingredient.ingredient_service import IngredientService
from app.services.stock.stock_transfer_service import StockTransferService
from tests.mock_peer_state import MockPeerState

models = [
    Ingredient,
    Warehouse,
    Stock,
    Supplier,
    SupplierIngredientSku,
    PurchaseOrder,
    PurchaseOrderLine,
    Recipe,
    RecipeItem,
    DailyStockAvailability,
    StockLedger,
    StockHold,
    StockReceipt,
    StockReceiptLine,
    StockIssue,
    Stocktake,
    ShrinkageResetAuditLog,
    StockAdjustment,
    IngredientPriceHistory,
    ShelfLifeRule,
    PrepTemplate,
    LabelTemplateConfig,
    ShelfLifeLabel,
    WasteDisposal,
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
    """Override Auth, Restaurant, and Payment client dependencies with MockTransport."""
    state = MockPeerState()
    auth_http = httpx.AsyncClient(base_url="http://auth.test", transport=state.auth_transport())
    rest_http = httpx.AsyncClient(
        base_url="http://restaurant.test",
        transport=state.restaurant_transport(),
    )
    pay_http = httpx.AsyncClient(
        base_url="http://payment.test",
        transport=state.payment_transport(),
    )
    app.dependency_overrides[get_user_auth_client] = lambda: UserAuthClient(
        base_url="http://auth.test",
        client=auth_http,
    )
    app.dependency_overrides[get_restaurant_client] = lambda: RestaurantClient(
        base_url="http://restaurant.test",
        client=rest_http,
    )
    app.dependency_overrides[get_payment_client] = lambda: PaymentClient(
        base_url="http://payment.test",
        client=pay_http,
    )
    try:
        yield state
    finally:
        app.dependency_overrides.pop(get_user_auth_client, None)
        app.dependency_overrides.pop(get_restaurant_client, None)
        app.dependency_overrides.pop(get_payment_client, None)
        asyncio.run(auth_http.aclose())
        asyncio.run(rest_http.aclose())
        asyncio.run(pay_http.aclose())


@pytest.fixture
def seeded_inv(db_session: Session, mock_peers: MockPeerState) -> dict[str, str]:
    """Seed branch-1 default warehouse, beef & broth ingredients, dish BOM, and RBAC tokens."""
    b1 = "branch-1"
    b2 = "branch-2"
    mock_peers.branches[b1] = {
        "id": b1,
        "restaurant_id": "rest-1",
        "name": "District 1",
        "is_serving": True,
    }
    mock_peers.branches[b2] = {
        "id": b2,
        "restaurant_id": "rest-1",
        "name": "District 7",
        "is_serving": True,
    }
    mock_peers.menu_items["dish-1"] = {
        "id": "dish-1",
        "name": "Mala Beef Pot",
        "price": "199000.00",
        "is_available": True,
    }
    mock_peers.menu_items["dish-2"] = {
        "id": "dish-2",
        "name": "Tomato Pot",
        "price": "159000.00",
        "is_available": True,
    }

    # Create MAIN warehouse (default)
    main_wh = Warehouse(
        branch_id=b1,
        name="D1 Main Warehouse",
        warehouse_type=WarehouseType.MAIN,
        storage_type="COLD",
        is_default=True,
        is_active=True,
        is_deleted=False,
    )
    db_session.add(main_wh)
    db_session.commit()
    db_session.refresh(main_wh)

    # Create ZONE warehouse (Kitchen, child of MAIN)
    kitchen_wh = Warehouse(
        branch_id=b1,
        name="D1 Kitchen Warehouse",
        warehouse_type=WarehouseType.ZONE,
        parent_warehouse_id=main_wh.id,
        storage_type="COLD",
        is_default=False,
        is_active=True,
        is_deleted=False,
    )
    db_session.add(kitchen_wh)
    db_session.commit()
    db_session.refresh(kitchen_wh)

    expiry = date.today() + timedelta(days=14)
    ing_svc = IngredientService(db_session)
    beef = ing_svc.create(
        IngredientCreateRequest(
            branch_id=b1,
            name="US Beef",
            category="MEAT",
            unit="kg",
            unit_cost=Decimal("300000.0000"),
            min_threshold=Decimal("5.0000"),
            opened_shelf_life_hours=24,
            initial_quantity=Decimal("20.0000"),
            primary_expiry_date=expiry,
        ),
        actor_id="seed",
    )
    broth = ing_svc.create(
        IngredientCreateRequest(
            branch_id=b1,
            name="Mala Broth Base",
            category="BROTH",
            unit="l",
            unit_cost=Decimal("100000.0000"),
            min_threshold=Decimal("12.0000"),
            opened_shelf_life_hours=48,
            initial_quantity=Decimal("10.0000"),
            primary_expiry_date=expiry,
        ),
        actor_id="seed",
    )

    recipe = Recipe(menu_item_id="dish-1", version=1, is_active=True, is_deleted=False)
    db_session.add(recipe)
    db_session.flush()
    db_session.add(
        RecipeItem(
            recipe_id=recipe.id,
            ingredient_id=beef.id,
            quantity_per_unit=Decimal("200.0000"),
            unit="g",
            is_deleted=False,
        )
    )
    db_session.add(
        RecipeItem(
            recipe_id=recipe.id,
            ingredient_id=broth.id,
            quantity_per_unit=Decimal("500.0000"),
            unit="ml",
            is_deleted=False,
        )
    )
    db_session.commit()

    # Transfer stock from MAIN to KITCHEN for test ingredients

    transfer_svc = StockTransferService(db_session)
    expiry = date.today() + timedelta(days=14)
    transfer_req = StockTransferCreateRequest(
        document_no=f"SEED-TRANSFER-{uuid4().hex[:8]}",
        source_warehouse_id=main_wh.id,
        dest_warehouse_id=kitchen_wh.id,
        lines=[
            StockTransferLineCreateRequest(
                ingredient_id=beef.id,
                lot_no="LOT-SEED-BEEF",
                expiry_date=expiry,
                requested_qty=Decimal("15.0000"),
                unit="kg",
            ),
            StockTransferLineCreateRequest(
                ingredient_id=broth.id,
                lot_no="LOT-SEED-BROTH",
                expiry_date=expiry,
                requested_qty=Decimal("8.0000"),
                unit="l",
            ),
        ],
        notes="Seed transfer for test fixtures",
    )
    transfer = transfer_svc.create_transfer(transfer_req, "seed")
    transfer_svc.complete_transfer(transfer.id, "seed")

    mock_peers.register_token(
        "it_admin",
        role_name="IT_ADMIN",
        permissions_bitmask=ROLE_BITMASKS["IT_ADMIN"],
        branch_id=None,
        sub="admin-1",
    )
    mock_peers.register_token(
        "manager_global",
        role_name="MANAGER",
        permissions_bitmask=ROLE_BITMASKS["MANAGER"],
        branch_id=None,
        sub="mgr-global",
    )
    mock_peers.register_token(
        "manager_b1",
        role_name="MANAGER",
        permissions_bitmask=ROLE_BITMASKS["MANAGER"],
        branch_id=b1,
        sub="mgr-b1",
    )
    mock_peers.register_token(
        "manager_b2",
        role_name="MANAGER",
        permissions_bitmask=ROLE_BITMASKS["MANAGER"],
        branch_id=b2,
        sub="mgr-b2",
    )
    mock_peers.register_token(
        "kds_b1",
        role_name="KITCHEN_KDS",
        permissions_bitmask=ROLE_BITMASKS["KITCHEN_KDS"],
        branch_id=b1,
        sub="kds-b1",
    )
    mock_peers.register_token(
        "customer",
        role_name="CUSTOMER",
        permissions_bitmask=ROLE_BITMASKS["CUSTOMER"],
        branch_id=None,
        sub="cust-1",
    )

    return {
        "branch_1_id": b1,
        "branch_2_id": b2,
        "warehouse_1_id": main_wh.id,
        "beef_id": beef.id,
        "broth_id": broth.id,
        "recipe_id": recipe.id,
    }
