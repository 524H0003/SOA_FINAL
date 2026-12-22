"""Main FastAPI application for Promotion & Reporting Facade Microservice."""

import uvicorn
from fastapi_controllers import create_router
from shared.app_factory import create_app, parse_cors_origins
from sqlalchemy import Engine

from app.core import database as db_module
from app.core.config import settings
from app.core.database import Base, init_database
from app.routers import campaign, promotion, report, voucher, voucher_hold


def get_engine() -> Engine:
    """Return the active SQLAlchemy engine dynamically for test overrides."""
    return db_module.engine


routers = [
    create_router(campaign.CampaignController),
    create_router(voucher.VoucherController),
    create_router(voucher_hold.VoucherHoldController),
    create_router(promotion.PromotionController),
    create_router(report.ReportController),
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
