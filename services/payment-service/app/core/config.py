"""Configuration settings for Payment & Tip Pool Microservice."""

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings with environment variable support."""

    PROJECT_NAME: str = "Payment Microservice"
    SERVICE_NAME: str = "payment-service"

    DATABASE_URL: str = "sqlite:///./payment.db"
    ORDER_SERVICE_URL: str = "http://order-service"
    RESTAURANT_SERVICE_URL: str = "http://restaurant-service"
    INVENTORY_SERVICE_URL: str = "http://inventory-service"
    PROMOTION_SERVICE_URL: str = "http://promotion-service"

    # SePay Gateway Settings (fail-closed when SEPAY_WEBHOOK_API_KEY is empty)
    SEPAY_WEBHOOK_API_KEY: str = ""
    SEPAY_BANK_CODE: str = "MB"
    SEPAY_ACCOUNT_NUMBER: str = ""
    SEPAY_ACCOUNT_NAME: str = "LAU A LA CARTE"

    # Event worker settings
    EVENT_QUEUE_NAME: str = "payment-service.events"

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
