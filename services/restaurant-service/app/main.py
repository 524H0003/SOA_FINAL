"""Main FastAPI application for Restaurant & Menu Service."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi_controllers import create_router

from app.core.config import settings
from app.core.database import init_db
from app.routers import restaurant, menu_item
import uvicorn

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle hook for startup and shutdown."""
    init_db()
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    lifespan=lifespan,
)

# Include Routers
app.include_router(create_router(restaurant.RestaurantController))
app.include_router(create_router(menu_item.MenuItemController))

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": settings.PROJECT_NAME}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=80, reload=False)
