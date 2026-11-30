"""Runtime resources shared by the Media Storage Service application."""

from sqlalchemy import Engine, StaticPool, create_engine
from sqlalchemy.sql.schema import MetaData

_ENGINE: Engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
_METADATA: MetaData = MetaData()


def get_engine() -> Engine:
    """Return the harmless in-memory engine used by the shared app factory."""
    return _ENGINE


def get_metadata() -> MetaData:
    """Return the empty metadata because this service owns no relational tables."""
    return _METADATA
