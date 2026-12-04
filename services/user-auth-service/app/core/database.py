"""Database setup, session dependency, and idempotent role seeding."""

from collections.abc import Generator

from app.core.config import settings
from sqlalchemy import Engine
from sqlalchemy.orm import DeclarativeBase, Session

from shared.database import (
    create_engine_from_settings,
    create_session_factory,
    init_db,
)
from shared.security.bitmask import ROLE_BITMASKS

_ROLE_DESCRIPTIONS: dict[str, str] = {
    "CUSTOMER": "Customer self-service role (ACT-01)",
    "WAITER_CASHIER": "Waiter and cashier operations role (ACT-02)",
    "KITCHEN_KDS": "Kitchen display and shelf-life label role (ACT-06)",
    "MARKETING": "Campaigns and voucher management role (ACT-04)",
    "MANAGER": "Branch manager operations and reporting role (ACT-03)",
    "IT_ADMIN": "System administrator full configuration role (ACT-05)",
}


class Base(DeclarativeBase):
    """Declarative model registry owned by User & Auth Service."""

    pass


engine: Engine = create_engine_from_settings(settings)
SessionLocal = create_session_factory(engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a session from the active SessionLocal so test monkeypatching applies."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_database() -> None:
    """Create all service tables and seed canonical 16-bit RBAC roles."""
    from app.models.event_outbox import EventOutbox  # noqa: F401, PLC0415
    from app.models.processed_event import ProcessedEvent  # noqa: F401, PLC0415
    from app.models.session import UserSession  # noqa: F401, PLC0415
    from app.models.user import User  # noqa: F401, PLC0415
    from app.models.user_audit_log import UserAuditLog  # noqa: F401, PLC0415
    from app.models.user_role import UserRole  # noqa: PLC0415

    init_db(Base.metadata, engine)

    db = SessionLocal()
    try:
        for role_name, bitmask in ROLE_BITMASKS.items():
            existing = db.query(UserRole).filter(UserRole.role_name == role_name).first()
            if existing is None:
                db.add(
                    UserRole(
                        role_name=role_name,
                        role_bitmask=bitmask,
                        description=_ROLE_DESCRIPTIONS.get(role_name),
                    )
                )
            else:
                existing.role_bitmask = bitmask
                existing.description = _ROLE_DESCRIPTIONS.get(role_name)
        db.commit()
    finally:
        db.close()
