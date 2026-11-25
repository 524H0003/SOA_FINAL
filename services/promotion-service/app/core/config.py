"""Configuration settings for Promotion Service."""


from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Promotion Microservice"
    SSL: bool | None = False

    # Database URL
    DATABASE_URL: str = "sqlite:///./promotion.db"

    # JWT Settings
    SECRET_KEY: str = "CHANGE_ME_IN_PRODUCTION"  # ruff: ignore[hardcoded-password-string]
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings: Settings = Settings()
