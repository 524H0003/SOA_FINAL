"""CLI helper for seeding development media objects into MinIO."""

import argparse
from pathlib import Path

from app.core.config import settings
from app.core.s3_client import S3StorageClient
from app.models.media_entity_type import MediaEntityType
from app.schemas.media_upload_response import MediaUploadResponse
from app.services.media_service import ALLOWED_CONTENT_TYPES, MediaService

_EXTENSION_TO_CONTENT_TYPE: dict[str, str] = {
    extension: content_type for content_type, extension in ALLOWED_CONTENT_TYPES.items()
}


def upload_local_file(
    file_path: Path,
    entity_type: MediaEntityType,
    object_key: str | None = None,
) -> MediaUploadResponse:
    """Upload a local image to the configured bucket and return its public URL."""
    extension = file_path.suffix.lower().lstrip(".")
    content_type = _EXTENSION_TO_CONTENT_TYPE.get(extension)
    if content_type is None:
        raise ValueError(f"Unsupported media extension: {extension}")
    storage = S3StorageClient(
        endpoint_url=settings.MINIO_ENDPOINT,
        access_key=settings.MINIO_ACCESS_KEY,
        secret_key=settings.MINIO_SECRET_KEY,
        region_name=settings.MINIO_REGION,
        bucket=settings.MINIO_BUCKET,
    )
    service = MediaService(settings, storage)
    resolved_key = object_key or service.generate_object_key(entity_type, extension)
    return service.upload_bytes(resolved_key, file_path.read_bytes(), content_type)


def main(argv: list[str] | None = None) -> None:
    """CLI entry point for uploading a local development image."""
    parser = argparse.ArgumentParser(description="Seed helper for Media Storage Service")
    parser.add_argument("--file", required=True, help="Path to a JPEG, PNG, or WebP image")
    parser.add_argument(
        "--entity-type",
        type=MediaEntityType,
        default=MediaEntityType.MENU_ITEMS,
        help="Owner category used in the generated object key",
    )
    parser.add_argument("--object-key", help="Optional explicit object key")
    args = parser.parse_args(argv)
    result = upload_local_file(Path(args.file), args.entity_type, args.object_key)
    print(result.public_url)  # noqa: T201 - CLI output is the helper contract


if __name__ == "__main__":
    main()
