"""Configuration settings for Promotion & Reporting Facade Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Promotion Microservice"
    SERVICE_NAME: str = "promotion-service"

    DATABASE_URL: str = "sqlite:///./promotion.db"
    ORDER_SERVICE_URL: str = "http://order-service"
    INVENTORY_SERVICE_URL: str = "http://inventory-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"

    # Event worker settings
    EVENT_QUEUE_NAME: str = "promotion-service.events"

    VOUCHER_HOLD_TTL_MINUTES: int = 15

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
