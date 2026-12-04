"""Configuration settings for the Media Storage & Distribution Service."""

from pydantic_settings import BaseSettings, SettingsConfigDict

from shared.service_settings import BaseServiceSettings


class Settings(BaseServiceSettings, BaseSettings):
    """Application settings loaded from environment variables."""

    PROJECT_NAME: str = "Media Storage & Distribution Microservice"
    SERVICE_NAME: str = "media-service"

    MINIO_ENDPOINT: str = "http://minio:9000"
    MINIO_ACCESS_KEY: str = "soa_minio"
    MINIO_SECRET_KEY: str = "change_me_minio"  # noqa: S105 - development default only
    MINIO_BUCKET: str = "restaurant-media"
    MINIO_REGION: str = "us-east-1"
    MEDIA_BASE_URL: str = "http://localhost/media"
    IMGPROXY_BASE_URL: str = "http://localhost/media"
    MAX_UPLOAD_BYTES: int = 5 * 1024 * 1024

    model_config = SettingsConfigDict(extra="ignore")


settings: Settings = Settings()
