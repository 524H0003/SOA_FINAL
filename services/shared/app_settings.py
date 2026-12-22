"""Protocol for service application settings."""

from typing import Protocol


class AppSettingsProtocol(Protocol):
    """Protocol for settings exposing PROJECT_NAME."""

    PROJECT_NAME: str
