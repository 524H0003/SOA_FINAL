"""Main FastAPI application for User & Auth Service."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi_controllers import create_router
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from shared.metrics.registry import MetricsMiddleware, create_metrics_registry
from shared.middleware.error_envelope import register_error_handlers
from shared.middleware.request_id import RequestIDMiddleware

from app.core.config import settings
from app.core.database import init_db
from app.routers import admin, auth, users

# Create metrics registry at module level
metrics_registry = create_metrics_registry()


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Lifecycle hook for startup and shutdown."""
    init_db()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

# Add request ID middleware (first to capture all requests)
app.add_middleware(RequestIDMiddleware)

# Add metrics middleware
app.add_middleware(MetricsMiddleware, registry=metrics_registry)

# Register error handlers
register_error_handlers(app)

# Include Routers
app.include_router(create_router(auth.AuthController))
app.include_router(create_router(users.UserController))
app.include_router(create_router(admin.AdminController))

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy", "service": settings.PROJECT_NAME}


@app.get("/metrics")
async def metrics() -> Response:
    """Prometheus metrics endpoint."""
    return Response(content=generate_latest(metrics_registry), media_type=CONTENT_TYPE_LATEST)


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
