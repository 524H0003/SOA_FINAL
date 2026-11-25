"""Main FastAPI application for Inventory Service."""

import uvicorn
from fastapi_controllers import create_router
from shared.app_factory import create_app
from sqlalchemy import Engine

from app.controllers import (
    hold,
    ingredient,
    inventory,
    inventory_ledger,
    recipe,
    stock_adjustment,
    stock_issue,
    stock_receipt,
    stocktake,
    warehouse,
)
from app.core.config import settings
from app.core.database import Base, engine

# Collect all routers
routers = [
    create_router(warehouse.WarehouseController),
    create_router(ingredient.IngredientController),
    create_router(inventory.InventoryController),
    create_router(recipe.RecipeController),
    create_router(stock_receipt.StockReceiptController),
    create_router(stock_issue.StockIssueController),
    create_router(stocktake.StocktakeController),
    create_router(stock_adjustment.StockAdjustmentController),
    create_router(inventory_ledger.InventoryLedgerController),
    create_router(hold.HoldController),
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
