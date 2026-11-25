"""Pytest configuration for Restaurant Service tests."""

import sys

from test_utils.fixtures import apply_test_fixtures

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.branch import Branch
from app.models.category import Category
from app.models.menu_item import MenuItem
from app.models.restaurant import Restaurant
from app.models.table import Table
from app.models.table_session import TableSession

models = [
    Restaurant,
    Branch,
    Category,
    MenuItem,
    Table,
    TableSession,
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
