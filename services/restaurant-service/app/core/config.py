"""Configuration settings for Restaurant & Menu Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "Restaurant & Menu Microservice"
    SERVICE_NAME: str = "restaurant-service"

    # Database
    DATABASE_URL: str = "sqlite:///./restaurant.db"

    # Peer service URLs
    USER_AUTH_SERVICE_URL: str = "http://user-auth-service"
    ORDER_SERVICE_URL: str = "http://order-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"

    # Message broker
    RABBITMQ_URL: str = "amqp://soa_rabbit:change_me_rabbit@rabbitmq:5672/"
    EXCHANGE_NAME: str = "soa.events"
    DLQ_NAME: str = "dlq.events"

    # CORS & Observability
    CORS_ORIGINS: str = (
        "http://localhost,http://localhost:80,http://localhost:5173,"
        "http://127.0.0.1,http://127.0.0.1:5173"
    )
    METRICS_ENABLED: bool = True
    LOG_LEVEL: str = "INFO"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings: Settings = Settings()
