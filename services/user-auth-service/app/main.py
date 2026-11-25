"""Main FastAPI application for User & Auth Service."""

import uvicorn
from app.core.config import settings
from app.core.database import engine
from app.routers import admin, auth, users
from fastapi_controllers import create_router
from sqlalchemy import Engine

from shared.app_factory import create_app
from shared.database import Base


def get_engine() -> Engine:
    """Return the active engine so startup uses patched test engines."""
    return engine


# Collect all routers
routers = [
    create_router(auth.AuthController),
    create_router(users.UserController),
    create_router(admin.AdminController),
]

# Create app using shared factory
app = create_app(
    settings=settings,
    routers=routers,
    base_metadata=Base.metadata,
    get_engine=get_engine,
    enable_metrics=True,
    enable_request_id=True,
    enable_error_handlers=True,
)

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
