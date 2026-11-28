"""Configuration settings for Payment Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Payment Microservice"
    SSL: bool | None = False

    # Database URL
    DATABASE_URL: str = "sqlite:///./payment.db"

    # JWT Settings
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # SePay Gateway Settings
    SEPAY_WEBHOOK_API_KEY: str = ""
    SEPAY_BANK_CODE: str = "MB"
    SEPAY_ACCOUNT_NUMBER: str = ""
    SEPAY_ACCOUNT_NAME: str = "LAU A LA CARTE"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings: Settings = Settings()
