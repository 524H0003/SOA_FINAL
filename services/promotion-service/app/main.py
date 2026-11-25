"""Main FastAPI application for Promotion Service."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi_controllers import create_router
from shared.middleware.error_envelope import register_error_handlers

from app.core.config import settings
from app.core.database import init_db
from app.routers import campaign, promotion, voucher, voucher_hold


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

# Register error handlers
register_error_handlers(app)

# Include Routers
app.include_router(create_router(campaign.CampaignController))
app.include_router(create_router(voucher.VoucherController))
app.include_router(create_router(voucher_hold.VoucherHoldController))
app.include_router(create_router(promotion.PromotionController))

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
