"""Protocol for service database settings."""

from typing import Protocol


class DatabaseSettingsProtocol(Protocol):
    """Protocol for settings exposing DATABASE_URL."""

    DATABASE_URL: str
