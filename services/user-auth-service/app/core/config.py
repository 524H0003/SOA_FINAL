"""Configuration settings for User & Auth Service."""

from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "User & Auth Microservice"
    SERVICE_NAME: str = "user-auth-service"

    # Database
    DATABASE_URL: str = "sqlite:///./user_auth.db"

    # Session & token signing (production must override via environment)
    SECRET_KEY: str = "dev_only_secret_key_must_be_overridden_in_production_32b"  # noqa: S105
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 60

    # Cookie settings
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    COOKIE_DOMAIN: str | None = None

    # Session inactivity timeout (BR-003: 5 minutes)
    SESSION_INACTIVITY_MINUTES: int = 5

    # Rate limiting for public auth endpoints
    AUTH_RATE_LIMIT_MAX_ATTEMPTS: int = 30
    AUTH_RATE_LIMIT_WINDOW_SECONDS: int = 60

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
