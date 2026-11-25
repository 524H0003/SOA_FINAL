"""Inventory service fixtures; only this service knows its models and startup hooks."""

import sys

from test_utils.fixtures import apply_test_fixtures

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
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

models = [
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
