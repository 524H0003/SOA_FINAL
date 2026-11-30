"""Configuration settings for Inventory & Procurement Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "Inventory Microservice"
    SERVICE_NAME: str = "inventory-service"

    DATABASE_URL: str = "sqlite:///./inventory.db"
    RESTAURANT_SERVICE_URL: str = "http://restaurant-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"

    # Event worker settings
    EVENT_QUEUE_NAME: str = "inventory-service.events"

    HOLD_DEFAULT_TTL_MINUTES: int = 15

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
