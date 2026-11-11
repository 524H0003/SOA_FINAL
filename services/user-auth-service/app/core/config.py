"""Configuration settings for User & Auth Service."""

from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "User & Auth Microservice"
    SSL: Optional[bool] = False

    TRANSACTION_URL: str = "http://transaction_service"

    # Database URL
    DATABASE_URL: str = "sqlite:///./user_auth.db"

    # JWT Settings
    SECRET_KEY: str = "your_jwt_secret_key_here"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings: Settings = Settings()