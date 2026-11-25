"""Configuration settings for User & Auth Service."""

from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "User & Auth Microservice"
    SSL: bool | None = False

    TRANSACTION_URL: str = "http://transaction_service"

    # Database URL
    DATABASE_URL: str = "sqlite:///./user_auth.db"

    # JWT Settings
    # Development-only default; production deployments must override via environment.
    SECRET_KEY: str = "your_jwt_secret_key_here_must_be_at_least_32_bytes_long_for_hs256"  # noqa: S105
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15  # Short-lived access token
    REFRESH_TOKEN_EXPIRE_DAYS: int = 60  # Long-lived refresh token

    # Cookie Settings
    COOKIE_SECURE: bool = False  # Set to True in production with HTTPS
    COOKIE_SAMESITE: Literal["lax", "strict", "none"] = "lax"
    COOKIE_DOMAIN: str | None = None

    # Session Settings
    SESSION_INACTIVITY_MINUTES: int = 5

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings: Settings = Settings()
