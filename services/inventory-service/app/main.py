"""Main FastAPI application for Inventory Service."""

import uvicorn
from shared.app_factory import create_app
from sqlalchemy import Engine

from app.core.config import settings
from app.core.database import Base, engine
from app.routers import inventory_router

# Collect all routers
routers = [
    inventory_router.warehouse_router,
    inventory_router.ingredient_router,
    inventory_router.inventory_router,
    inventory_router.recipe_router,
    inventory_router.stock_receipt_router,
    inventory_router.stock_issue_router,
    inventory_router.stocktake_router,
    inventory_router.stock_adjustment_router,
    inventory_router.inventory_ledger_router,
    inventory_router.hold_router,
]


def get_engine() -> Engine:
    """Return the active engine so startup uses patched test engines."""
    return engine


# Create app using shared factory
app = create_app(
    settings=settings,
    routers=routers,
    base_metadata=Base.metadata,
    get_engine=get_engine,
)

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
