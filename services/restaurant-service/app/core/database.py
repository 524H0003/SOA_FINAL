"""Database setup and session management."""

from collections.abc import Generator

from sqlalchemy import StaticPool, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

# Database URL from settings
DATABASE_URL = settings.DATABASE_URL

engine = create_engine(
    DATABASE_URL,
    poolclass=StaticPool,
    pool_pre_ping=True,
    echo=False,
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class Base(DeclarativeBase):
    """Declarative model registry; common fields are supplied by BaseEntity."""

def get_db() -> Generator[Session, None, None]:
    """Dependency for getting database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db() -> None:
    """Initialize database tables."""
    # Import models here to register them with Base.metadata
    # This avoids circular imports since models import Base from this module
    from app.models.branch import Branch  # noqa: F401
    from app.models.category import Category  # noqa: F401
    from app.models.menu_item import MenuItem  # noqa: F401
    from app.models.restaurant import Restaurant  # noqa: F401
    from app.models.table import Table, TableSession  # noqa: F401
    Base.metadata.create_all(bind=engine)
