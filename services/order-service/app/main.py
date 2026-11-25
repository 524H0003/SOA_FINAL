"""Main FastAPI application for Order Service."""

import uvicorn
from fastapi_controllers import create_router
from shared.app_factory import create_app
from shared.database import Base
from sqlalchemy import Engine

from app.core.config import settings
from app.core.database import engine
from app.routers import order, order_item


def get_engine() -> Engine:
    """Return the active engine so startup uses patched test engines."""
    return engine


# Collect all routers
routers = [
    create_router(order.OrderController),
    create_router(order_item.OrderItemController),
]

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
