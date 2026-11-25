"""Shared CLI helper base class for all services."""

import argparse
import sys
from abc import ABC, abstractmethod
from typing import Protocol

from sqlalchemy.orm import Session
from sqlalchemy.sql.schema import MetaData

from shared.database import create_engine_from_settings, create_session_factory, init_db


class SettingsProtocol(Protocol):
    """Protocol for settings with DATABASE_URL and PROJECT_NAME."""

    DATABASE_URL: str
    PROJECT_NAME: str


class CLIHelper(ABC):
    """Base CLI helper class for service management commands.

    Services should extend this class and implement seed_data().
    """

    def __init__(self, settings: SettingsProtocol, base_metadata: MetaData) -> None:
        """Initialize CLI helper.

        Args:
            settings: Settings instance with DATABASE_URL.
            base_metadata: SQLAlchemy Base.metadata (e.g., Base.metadata).
        """
        self.settings = settings
        self.base_metadata = base_metadata
        self.engine = create_engine_from_settings(settings)
        self.session_factory = create_session_factory(self.engine)

    def init_db(self) -> None:
        """Initialize database tables."""
        init_db(self.base_metadata, self.engine)
        sys.stdout.write("Database tables created successfully.\n")

    @abstractmethod
    def seed_data(self, db: Session, count: int) -> list[object]:
        """Seed database with test data.

        Args:
            db: Database session.
            count: Number of records to create.

        Returns:
            List of created entities.
        """

    def seed_all(self, **counts: int) -> None:
        """Seed all entities with specified counts.

        Args:
            **counts: Keyword arguments mapping entity names to counts.
        """
        db = self.session_factory()
        try:
            for entity_name, count in counts.items():
                method_name = f"seed_{entity_name}"
                if hasattr(self, method_name):
                    method = getattr(self, method_name)
                    method(db, count)
                    sys.stdout.write(f"Seeded {count} {entity_name}(s).\n")
                else:
                    sys.stdout.write(f"No seed method for {entity_name}, skipping.\n")
        finally:
            db.close()

    def run(self, args: list[str] | None = None) -> None:
        """Run CLI with parsed arguments.

        Args:
            args: Command line arguments (defaults to sys.argv[1:]).
        """
        parser = argparse.ArgumentParser(description=f"{self.settings.PROJECT_NAME} CLI Helper")
        subparsers = parser.add_subparsers(dest="command", required=True)

        subparsers.add_parser("init-db", help="Initialize database tables")

        seed_parser = subparsers.add_parser("seed", help="Seed database with test data")
        self._add_seed_arguments(seed_parser)

        parsed_args = parser.parse_args(args)

        if parsed_args.command == "init-db":
            self.init_db()
        elif parsed_args.command == "seed":
            seed_kwargs = {
                key: value
                for key, value in vars(parsed_args).items()
                if key != "command" and value is not None
            }
            self.seed_all(**seed_kwargs)
        else:
            parser.print_help()
            sys.exit(1)

    def _add_seed_arguments(self, parser: argparse.ArgumentParser) -> None:
        """Add seed arguments to parser. Override in subclass to customize."""
        parser.add_argument("--count", type=int, default=20, help="Number of records to seed")


def create_cli_helper(settings: SettingsProtocol, base_metadata: MetaData) -> CLIHelper:
    """Factory function to create CLI helper.

    Args:
        settings: Settings instance.
        base_metadata: SQLAlchemy Base.metadata.

    Returns:
        CLIHelper instance (must be subclassed by service).
    """
    raise NotImplementedError("Services must implement their own CLIHelper subclass")
