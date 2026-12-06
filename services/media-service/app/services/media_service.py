"""Domain service for validating, storing, and deleting media objects."""

import re
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.core.config import Settings
from app.core.storage_protocol import MediaStorageProtocol
from app.models.media_entity_type import MediaEntityType
from app.schemas.media_delete_response import MediaDeleteResponse
from app.schemas.media_upload_response import MediaUploadResponse

ALLOWED_CONTENT_TYPES: dict[str, str] = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}
_OBJECT_KEY_PATTERN: re.Pattern[str] = re.compile(r"^[A-Za-z0-9][A-Za-z0-9/._-]*$")
_MAX_OBJECT_KEY_LENGTH = 512


class MediaService:
    """Validate uploads, persist objects, and produce public delivery URLs."""

    def __init__(self, settings: Settings, storage: MediaStorageProtocol) -> None:
        """Initialize the media domain service with settings and object storage."""
        self.settings = settings
        self.storage = storage

    async def upload(
        self,
        file: UploadFile,
        entity_type: MediaEntityType,
    ) -> MediaUploadResponse:
        """Validate an uploaded image and persist it under a generated object key."""
        content_type = self._validate_content_type(file.content_type)
        extension = ALLOWED_CONTENT_TYPES[content_type]
        self._validate_extension(file.filename, extension)
        body = await file.read(self.settings.MAX_UPLOAD_BYTES + 1)
        self._validate_size(body)
        object_key = self.generate_object_key(entity_type, extension)
        return self.upload_bytes(object_key, body, content_type)

    def upload_bytes(
        self,
        object_key: str,
        body: bytes,
        content_type: str,
    ) -> MediaUploadResponse:
        """Persist validated bytes under an explicit object key."""
        self._validate_object_key(object_key)
        validated_content_type = self._validate_content_type(content_type)
        self._validate_size(body)
        self.storage.put_object(object_key, body, validated_content_type)
        return MediaUploadResponse(
            object_key=object_key,
            public_url=self.build_public_url(object_key),
            content_type=validated_content_type,
            size_bytes=len(body),
        )

    def delete(self, object_key: str) -> MediaDeleteResponse:
        """Delete an existing object key from storage."""
        self._validate_object_key(object_key)
        if not self.storage.object_exists(object_key):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "MEDIA_NOT_FOUND", "message": "Media object not found"},
            )
        self.storage.delete_object(object_key)
        return MediaDeleteResponse(object_key=object_key, deleted=True)

    def build_public_url(self, object_key: str) -> str:
        """Build the gateway URL that serves the object through Imgproxy."""
        base_url = self.settings.MEDIA_BASE_URL.rstrip("/")
        return f"{base_url}/insecure/plain/s3://{self.settings.MINIO_BUCKET}/{object_key}"

    @staticmethod
    def _validate_content_type(content_type: str | None) -> str:
        """Reject missing or unsupported image content types."""
        if content_type is None or content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail={
                    "code": "MEDIA_TYPE_UNSUPPORTED",
                    "message": "Only JPEG, PNG, and WebP images are supported",
                },
            )
        return content_type

    @staticmethod
    def _validate_extension(filename: str | None, expected_extension: str) -> None:
        """Ensure the filename extension agrees with the declared content type."""
        if filename is None or "." not in filename:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail={
                    "code": "MEDIA_TYPE_UNSUPPORTED",
                    "message": "Uploaded file must have an image extension",
                },
            )
        extension = filename.rsplit(".", 1)[-1].lower()
        if extension != expected_extension:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail={
                    "code": "MEDIA_TYPE_MISMATCH",
                    "message": "Filename extension does not match the content type",
                },
            )

    def _validate_size(self, body: bytes) -> None:
        """Reject empty payloads and payloads above the configured limit."""
        if not body:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "MEDIA_EMPTY", "message": "Uploaded file is empty"},
            )
        if len(body) > self.settings.MAX_UPLOAD_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail={"code": "MEDIA_TOO_LARGE", "message": "Uploaded file is too large"},
            )

    @staticmethod
    def _validate_object_key(object_key: str) -> None:
        """Reject unsafe or malformed object keys."""
        if (
            not object_key
            or len(object_key) > _MAX_OBJECT_KEY_LENGTH
            or ".." in object_key
            or _OBJECT_KEY_PATTERN.fullmatch(object_key) is None
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "MEDIA_INVALID_KEY", "message": "Invalid media object key"},
            )

    @staticmethod
    def generate_object_key(entity_type: MediaEntityType, extension: str) -> str:
        """Generate a collision-resistant, date-partitioned object key."""
        now = datetime.now(UTC)
        return f"{entity_type.value}/{now:%Y}/{now:%m}/{uuid4().hex}.{extension}"
