"""Main FastAPI application for Promotion Service."""

import uvicorn
from fastapi_controllers import create_router
from shared.app_factory import create_app
from shared.database import Base
from sqlalchemy import Engine

from app.core.config import settings
from app.core.database import engine
from app.routers import campaign, promotion, voucher, voucher_hold


def get_engine() -> Engine:
    """Return the active engine so startup uses patched test engines."""
    return engine


# Collect all routers
routers = [
    create_router(campaign.CampaignController),
    create_router(voucher.VoucherController),
    create_router(voucher_hold.VoucherHoldController),
    create_router(promotion.PromotionController),
]

# Create app using shared factory
app = create_app(
    settings=settings,
    routers=routers,
    base_metadata=Base.metadata,
    get_engine=get_engine,
    enable_error_handlers=True,
)

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
