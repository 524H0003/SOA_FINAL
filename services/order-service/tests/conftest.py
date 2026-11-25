"""Order service fixtures; only this service knows its models and startup hooks."""

import sys

from test_utils.fixtures import apply_test_fixtures

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, get_db
from app.main import app
from app.models.order import Order
from app.models.order_item import OrderItem

models = [
    Order,
    OrderItem,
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
