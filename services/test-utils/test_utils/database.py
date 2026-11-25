"""Isolated SQLite database shared by the threads of a single test."""

from __future__ import annotations

from collections.abc import Iterator
from contextlib import contextmanager

from sqlalchemy import MetaData, create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool


class MemoryDatabase:
    """Own a fresh in-memory engine and its sessions; never use a configured URL."""

    def __init__(self, metadata: MetaData) -> None:
        """Initialize with SQLAlchemy metadata for schema creation."""
        self.metadata = metadata
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        self.session_factory = sessionmaker(bind=self.engine, autoflush=False)

    @contextmanager
    def lifespan(self) -> Iterator[MemoryDatabase]:
        """Create the schema and always dispose the database, even on failure."""
        try:
            self.metadata.create_all(self.engine)
            yield self
        finally:
            self.engine.dispose()

    def get_db(self) -> Iterator[Session]:
        """Provide a request-local session suitable for a FastAPI override."""
        with self.session_factory() as session:
            yield session
