"""Database setup and session management."""

from sqlalchemy import StaticPool, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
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

Base = declarative_base()

def get_db():
    """Dependency for getting database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """Initialize database tables."""
    from app.models.address import Address
    from app.models.user import User

    # Keep model imports local while ensuring both user tables are registered.
    _ = (Address, User)
    Base.metadata.create_all(bind=engine)