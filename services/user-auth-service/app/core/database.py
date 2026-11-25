"""Database setup and session management."""

from collections.abc import Generator

from sqlalchemy import StaticPool, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings
from app.models.address import Address
from app.models.session import UserSession
from app.models.user import User
from app.models.user_role import UserRole
from shared.security.bitmask import ROLE_BITMASKS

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
    # Ensure all tables are registered.
    _ = (Address, User, UserRole, UserSession)
    Base.metadata.create_all(bind=engine)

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
