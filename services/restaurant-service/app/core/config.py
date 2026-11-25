"""Configuration settings for Restaurant & Menu Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Restaurant & Menu Microservice"
    SSL: bool | None = False

    # Database URL
    DATABASE_URL: str = "sqlite:///./restaurant.db"

    # JWT Settings
    SECRET_KEY: str = "your_jwt_secret_key_here"  # pragma: allowlist secret
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings: Settings = Settings()
