"""Configuration settings for Promotion & Reporting Facade Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Promotion Microservice"
    SERVICE_NAME: str = "promotion-service"
    SSL: bool | None = False

    DATABASE_URL: str = "sqlite:///./promotion.db"
    USER_AUTH_SERVICE_URL: str = "http://user-auth-service"
    ORDER_SERVICE_URL: str = "http://order-service"
    INVENTORY_SERVICE_URL: str = "http://inventory-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"
    RABBITMQ_URL: str = "amqp://soa_rabbit:change_me_rabbit@rabbitmq:5672/"

    CORS_ORIGINS: str = "http://localhost,http://localhost:80,http://localhost:5173"
    METRICS_ENABLED: bool = True
    LOG_LEVEL: str = "INFO"
    VOUCHER_HOLD_TTL_MINUTES: int = 15

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings: Settings = Settings()
