"""Configuration settings for Restaurant & Menu Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "Restaurant & Menu Microservice"
    SERVICE_NAME: str = "restaurant-service"

    # Database
    DATABASE_URL: str = "sqlite:///./restaurant.db"

    # Peer service URLs
    ORDER_SERVICE_URL: str = "http://order-service"
    PAYMENT_SERVICE_URL: str = "http://payment-service"

    # Media storage and delivery
    MEDIA_BASE_URL: str = "http://localhost/media"
    MINIO_BUCKET: str = "restaurant-media"

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
