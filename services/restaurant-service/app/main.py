"""Main FastAPI application for Restaurant & Menu Service."""

import uvicorn
from app.core.config import settings
from app.core.database import engine
from app.routers import (
    branch,
    category,
    menu_item,
    restaurant,
    table,
    table_session,
)
from fastapi_controllers import create_router
from sqlalchemy import Engine

from shared.app_factory import create_app
from shared.database import Base


def get_engine() -> Engine:
    """Return the active engine so startup uses patched test engines."""
    return engine


# Collect all routers
routers = [
    create_router(restaurant.RestaurantController),
    create_router(menu_item.MenuItemController),
    create_router(branch.BranchController),
    create_router(category.CategoryController),
    create_router(table.TableController),
    create_router(table_session.TableSessionController),
]

# Create app using shared factory
app = create_app(
    settings=settings,
    routers=routers,
    base_metadata=Base.metadata,
    get_engine=get_engine,
)

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=80, reload=False)  # pragma: no cover
