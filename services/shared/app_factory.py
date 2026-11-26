"""Shared FastAPI application factory for all services."""

from collections.abc import AsyncGenerator, Callable, Sequence
from contextlib import asynccontextmanager
from typing import Protocol

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.routing import APIRouter
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from sqlalchemy import Engine
from sqlalchemy.sql.schema import MetaData

from shared.database import init_db
from shared.metrics.registry import MetricsMiddleware, create_metrics_registry
from shared.middleware.error_envelope import register_error_handlers
from shared.middleware.request_id import RequestIDMiddleware


class SettingsProtocol(Protocol):
    """Protocol for settings with PROJECT_NAME."""

    PROJECT_NAME: str


def create_app(
    settings: SettingsProtocol,
    routers: Sequence[APIRouter],
    base_metadata: MetaData,
    get_engine: Callable[[], Engine],
    *,
    title: str | None = None,
    version: str = "1.0.0",
    enable_metrics: bool = False,
    enable_request_id: bool = False,
    enable_error_handlers: bool = False,
    on_startup: Callable[[], None] | None = None,
    cors_origins: list[str] | None = None,
) -> FastAPI:
    """Create FastAPI application with standard middleware and configuration.

    Args:
        settings: Settings instance with PROJECT_NAME attribute.
        routers: Sequence of FastAPI routers to include.
        base_metadata: SQLAlchemy Base.metadata for database initialization.
        get_engine: Callable returning the active engine, so tests can patch it.
        title: Application title (defaults to settings.PROJECT_NAME).
        version: Application version.
        enable_metrics: Enable Prometheus metrics middleware and /metrics endpoint.
        enable_request_id: Enable request ID middleware.
        enable_error_handlers: Enable standardized error handlers.
        on_startup: Optional service-specific startup hook after schema creation.
        cors_origins: CORS allowed origins (defaults to ["*"]).

    Returns:
        Configured FastAPI application.
    """
    app_title = title or settings.PROJECT_NAME

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
        """Lifecycle hook for startup and shutdown."""
        init_db(base_metadata, get_engine())
        if on_startup is not None:
            on_startup()
        yield

    app = FastAPI(
        title=app_title,
        version=version,
        lifespan=lifespan,
    )

    if enable_request_id:
        app.add_middleware(RequestIDMiddleware)

    if enable_metrics:
        metrics_registry = create_metrics_registry()
        app.add_middleware(MetricsMiddleware, registry=metrics_registry)

        @app.get("/metrics")
        async def metrics() -> Response:
            """Prometheus metrics endpoint."""
            return Response(
                content=generate_latest(metrics_registry),
                media_type=CONTENT_TYPE_LATEST,
            )

    if enable_error_handlers:
        register_error_handlers(app)

    for router in routers:
        app.include_router(router)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    async def health_check() -> dict[str, str]:
        """Health check endpoint."""
        return {"status": "healthy", "service": app_title}

    return app
