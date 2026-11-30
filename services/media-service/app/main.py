"""Main FastAPI application for the Media Storage & Distribution Service."""

import uvicorn
from app.core.config import settings
from app.core.runtime import get_engine, get_metadata
from app.routers.media import MediaController
from fastapi_controllers import create_router

from shared.app_factory import create_app

routers = [create_router(MediaController)]

app = create_app(
    settings=settings,
    routers=routers,
    base_metadata=get_metadata(),
    get_engine=get_engine,
    enable_metrics=settings.METRICS_ENABLED,
    enable_request_id=True,
    enable_error_handlers=True,
    service_name=settings.SERVICE_NAME,
)

if __name__ == "__main__":
    uvicorn.run(
        app,
        host="0.0.0.0",  # noqa: S104 - required for container port mapping
        port=80,
        reload=False,
    )
