"""Configuration settings for Order & Kitchen (KDS) Microservice."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "Order Microservice"
    SERVICE_NAME: str = "order-service"
    SSL: bool | None = False

    DATABASE_URL: str = "sqlite:///./order.db"
    USER_AUTH_SERVICE_URL: str = "http://user-auth-service"
    RESTAURANT_SERVICE_URL: str = "http://restaurant-service"
    INVENTORY_SERVICE_URL: str = "http://inventory-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"
    PROMOTION_SERVICE_URL: str = "http://promotion-service"
    RABBITMQ_URL: str = "amqp://soa_rabbit:change_me_rabbit@rabbitmq:5672/"

    CORS_ORIGINS: str = "http://localhost,http://localhost:80,http://localhost:5173"
    METRICS_ENABLED: bool = True
    LOG_LEVEL: str = "INFO"
    QUOTE_TTL_MINUTES: int = 15

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings: Settings = Settings()
