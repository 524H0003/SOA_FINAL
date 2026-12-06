"""Worker entrypoint for Inventory Service event processing."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from shared.app_factory import create_app, parse_cors_origins
from shared.metrics.registry import create_metrics_bundle
from shared.workers.event_worker import EventWorker, lifespan_worker
from sqlalchemy import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.consumers.inventory_event_consumer import InventoryEventConsumer
from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, init_database


def get_engine() -> Engine:
    """Return the active engine dynamically so test monkeypatches take effect."""
    return db_module.engine


def get_session_factory() -> sessionmaker[Session]:
    """Return a session factory for the worker."""
    return sessionmaker(bind=db_module.engine, expire_on_commit=False)


worker_metrics = create_metrics_bundle()

event_worker = EventWorker(
    session_factory=get_session_factory(),
    rabbitmq_url=settings.RABBITMQ_URL,
    exchange_name=settings.EXCHANGE_NAME,
    queue_name=settings.EVENT_QUEUE_NAME,
    consumer=InventoryEventConsumer(),
    consumer_name="inventory-service",
    service_name="inventory-service-worker",
    metrics=worker_metrics,
    relay_interval_seconds=settings.OUTBOX_RELAY_INTERVAL_SECONDS,
    batch_size=settings.OUTBOX_BATCH_SIZE,
)


@asynccontextmanager
async def worker_lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Worker lifespan: register ORM models and start/stop EventWorker."""
    init_database()
    async with lifespan_worker(event_worker):
        yield


app = create_app(
    settings=settings,
    routers=[],
    base_metadata=Base.metadata,
    get_engine=get_engine,
    on_startup=init_database,
    enable_metrics=True,
    enable_request_id=True,
    enable_error_handlers=True,
    cors_origins=parse_cors_origins(settings.CORS_ORIGINS),
    service_name="inventory-service-worker",
)

app.router.lifespan_context = worker_lifespan
event_worker.metrics = getattr(app.state, "metrics", worker_metrics)


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
