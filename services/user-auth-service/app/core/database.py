"""Database setup and session management."""

from shared.database import (
    create_engine_from_settings,
    create_get_db,
    create_session_factory,
    init_db,
)
from shared.security.bitmask import ROLE_BITMASKS
from sqlalchemy import Engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    """Declarative model registry for this service."""

    pass


# Create engine from settings
engine: Engine = create_engine_from_settings(settings)

# Create session factory
SessionLocal = create_session_factory(engine)

# FastAPI dependency
get_db = create_get_db(SessionLocal)


# Initialize database tables
def init_database() -> None:
    """Initialize database tables."""
    # Import models here to register them with Base.metadata
    # This avoids circular imports since models import Base from this module
    # These imports are needed for SQLAlchemy relationship resolution
    from app.models.session import UserSession  # noqa: F401, PLC0415
    from app.models.user import User  # noqa: F401, PLC0415
    from app.models.user_role import UserRole  # noqa: PLC0415

    init_db(Base.metadata, engine)

    # Seed default roles if not exist
    db = SessionLocal()
    try:
        for role_name, bitmask in ROLE_BITMASKS.items():
            existing = db.query(UserRole).filter(UserRole.role_name == role_name).first()
            if not existing:
                role = UserRole(role_name=role_name, role_bitmask=bitmask)
                db.add(role)
        db.commit()
    finally:
        db.close()
