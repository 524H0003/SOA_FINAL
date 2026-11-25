"""Main FastAPI application for Inventory Service."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import init_db
from app.routers import inventory_router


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

# Include Routers
app.include_router(inventory_router.warehouse_router)
app.include_router(inventory_router.ingredient_router)
app.include_router(inventory_router.inventory_router)
app.include_router(inventory_router.recipe_router)
app.include_router(inventory_router.stock_receipt_router)
app.include_router(inventory_router.stock_issue_router)
app.include_router(inventory_router.stocktake_router)
app.include_router(inventory_router.stock_adjustment_router)
app.include_router(inventory_router.inventory_ledger_router)
app.include_router(inventory_router.hold_router)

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


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
