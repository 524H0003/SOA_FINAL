"""Configuration settings for Payment & Tip Pool Microservice."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Payment Microservice"
    SERVICE_NAME: str = "payment-service"
    SSL: bool | None = False

    DATABASE_URL: str = "sqlite:///./payment.db"
    USER_AUTH_SERVICE_URL: str = "http://user-auth-service"
    ORDER_SERVICE_URL: str = "http://order-service"
    RESTAURANT_SERVICE_URL: str = "http://restaurant-service"
    INVENTORY_SERVICE_URL: str = "http://inventory-service"
    PROMOTION_SERVICE_URL: str = "http://promotion-service"
    RABBITMQ_URL: str = "amqp://soa_rabbit:change_me_rabbit@rabbitmq:5672/"

    # SePay Gateway Settings (fail-closed when SEPAY_WEBHOOK_API_KEY is empty)
    SEPAY_WEBHOOK_API_KEY: str = ""
    SEPAY_BANK_CODE: str = "MB"
    SEPAY_ACCOUNT_NUMBER: str = ""
    SEPAY_ACCOUNT_NAME: str = "LAU A LA CARTE"

    CORS_ORIGINS: str = "http://localhost,http://localhost:80,http://localhost:5173"
    METRICS_ENABLED: bool = True
    LOG_LEVEL: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings: Settings = Settings()
