"""FastAPI dependency factories for the Media Storage Service."""

from app.core.config import settings
from app.core.s3_client import S3StorageClient
from app.services.media_service import MediaService


def get_media_service() -> MediaService:
    """Build the media service backed by the configured MinIO bucket."""
    storage = S3StorageClient(
        endpoint_url=settings.MINIO_ENDPOINT,
        access_key=settings.MINIO_ACCESS_KEY,
        secret_key=settings.MINIO_SECRET_KEY,
        region_name=settings.MINIO_REGION,
        bucket=settings.MINIO_BUCKET,
    )
    return MediaService(settings, storage)
