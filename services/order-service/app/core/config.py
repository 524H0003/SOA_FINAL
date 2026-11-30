"""Configuration settings for Order & Kitchen (KDS) Microservice."""

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "Order Microservice"
    SERVICE_NAME: str = "order-service"

    DATABASE_URL: str = "sqlite:///./order.db"
    RESTAURANT_SERVICE_URL: str = "http://restaurant-service"
    INVENTORY_SERVICE_URL: str = "http://inventory-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"
    PROMOTION_SERVICE_URL: str = "http://promotion-service"

    # Event worker settings
    EVENT_QUEUE_NAME: str = "order-service.events"

    QUOTE_TTL_MINUTES: int = 15

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
