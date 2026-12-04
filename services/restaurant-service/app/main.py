"""Main FastAPI application for Restaurant & Menu Service."""

import uvicorn
from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, init_database
from app.routers import (
    branch,
    category,
    menu_item,
    portal_config,
    restaurant,
    review,
    service_call,
    table,
    table_session,
    tax_config,
)
from fastapi_controllers import create_router
from sqlalchemy import Engine

from shared.app_factory import create_app, parse_cors_origins


def get_engine() -> Engine:
    """Return the active engine dynamically so test monkeypatches take effect."""
    return db_module.engine


routers = [
    create_router(restaurant.RestaurantController),
    create_router(branch.BranchController),
    create_router(category.CategoryController),
    create_router(menu_item.MenuItemController),
    create_router(table.TableController),
    create_router(table_session.TableSessionController),
    create_router(review.ReviewController),
    create_router(service_call.ServiceCallController),
    create_router(tax_config.TaxConfigController),
    create_router(portal_config.PortalConfigController),
]

app = create_app(
    settings=settings,
    routers=routers,
    base_metadata=Base.metadata,
    get_engine=get_engine,
    on_startup=init_database,
    enable_metrics=settings.METRICS_ENABLED,
    enable_request_id=True,
    enable_error_handlers=True,
    cors_origins=parse_cors_origins(settings.CORS_ORIGINS),
    service_name=settings.SERVICE_NAME,
)

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
