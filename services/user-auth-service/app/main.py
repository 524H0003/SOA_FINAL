"""Main FastAPI application for User & Auth Service."""

import uvicorn
from fastapi_controllers import create_router
from shared.app_factory import create_app, parse_cors_origins
from sqlalchemy import Engine

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, init_database
from app.routers import admin, auth, users


def get_engine() -> Engine:
    """Return the active database engine dynamically so test monkeypatches apply."""
    return db_module.engine


routers = [
    create_router(auth.AuthController),
    create_router(users.UserController),
    create_router(admin.AdminController),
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
