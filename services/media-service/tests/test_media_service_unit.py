"""Unit tests for media validation, storage, and URL generation."""

from io import BytesIO

import pytest
from fastapi import HTTPException, UploadFile
from starlette.datastructures import Headers

from app.core.config import settings
from app.models.media_entity_type import MediaEntityType
from app.services.media_service import MediaService
from tests.fake_storage import FakeStorage


def _upload_file(
    filename: str,
    content_type: str | None,
    body: bytes,
) -> UploadFile:
    """Build an UploadFile with explicit content-type headers."""
    headers = Headers() if content_type is None else Headers({"content-type": content_type})
    return UploadFile(file=BytesIO(body), filename=filename, headers=headers)


@pytest.mark.unit
@pytest.mark.asyncio
async def test_upload_persists_object_and_builds_public_url(storage: FakeStorage) -> None:
    """A valid image is stored and exposed through the gateway URL."""
    service = MediaService(settings, storage)
    result = await service.upload(
        _upload_file("dish.png", "image/png", b"image-bytes"),
        MediaEntityType.MENU_ITEMS,
    )
    assert result.object_key in storage.objects
    assert storage.objects[result.object_key] == b"image-bytes"
    assert storage.content_types[result.object_key] == "image/png"
    assert result.public_url.startswith(settings.MEDIA_BASE_URL)
    assert "/insecure/plain/s3://restaurant-media/menu-items/" in result.public_url
    assert result.size_bytes == len(b"image-bytes")


@pytest.mark.unit
@pytest.mark.asyncio
async def test_upload_rejects_unsupported_content_type(storage: FakeStorage) -> None:
    """Unsupported content types are rejected before storage."""
    service = MediaService(settings, storage)
    with pytest.raises(HTTPException) as exc:
        await service.upload(
            _upload_file("dish.gif", "image/gif", b"image-bytes"),
            MediaEntityType.MENU_ITEMS,
        )
    assert exc.value.status_code == 415
    assert storage.objects == {}


@pytest.mark.unit
@pytest.mark.asyncio
async def test_upload_rejects_extension_mismatch(storage: FakeStorage) -> None:
    """A filename extension must agree with the declared content type."""
    service = MediaService(settings, storage)
    with pytest.raises(HTTPException) as exc:
        await service.upload(
            _upload_file("dish.jpg", "image/png", b"image-bytes"),
            MediaEntityType.MENU_ITEMS,
        )
    assert exc.value.status_code == 415
    assert storage.objects == {}


@pytest.mark.unit
@pytest.mark.asyncio
async def test_upload_rejects_empty_and_oversized_payloads(storage: FakeStorage) -> None:
    """Empty and oversized uploads are rejected."""
    service = MediaService(settings, storage)
    with pytest.raises(HTTPException) as empty_exc:
        await service.upload(
            _upload_file("dish.png", "image/png", b""),
            MediaEntityType.MENU_ITEMS,
        )
    assert empty_exc.value.status_code == 400
    with pytest.raises(HTTPException) as large_exc:
        await service.upload(
            _upload_file("dish.png", "image/png", b"x" * (settings.MAX_UPLOAD_BYTES + 1)),
            MediaEntityType.MENU_ITEMS,
        )
    assert large_exc.value.status_code == 413
    assert storage.objects == {}


@pytest.mark.unit
def test_delete_existing_and_missing_objects() -> None:
    """Delete removes existing objects and reports missing keys."""
    storage = FakeStorage.with_object("menu-items/2026/01/dish.png", b"image", "image/png")
    service = MediaService(settings, storage)
    deleted = service.delete("menu-items/2026/01/dish.png")
    assert deleted.deleted is True
    assert storage.deleted == ["menu-items/2026/01/dish.png"]
    with pytest.raises(HTTPException) as exc:
        service.delete("menu-items/2026/01/dish.png")
    assert exc.value.status_code == 404


@pytest.mark.unit
@pytest.mark.parametrize(
    "object_key",
    ["", "../secret.png", "bad key.png", "x" * 513],
)
def test_delete_rejects_invalid_object_keys(object_key: str) -> None:
    """Unsafe object keys are rejected before storage access."""
    service = MediaService(settings, FakeStorage())
    with pytest.raises(HTTPException) as exc:
        service.delete(object_key)
    assert exc.value.status_code == 400


@pytest.mark.unit
def test_generate_object_key_uses_entity_type_and_extension() -> None:
    """Generated keys are partitioned by entity type, date, and extension."""
    key = MediaService.generate_object_key(MediaEntityType.RESTAURANTS, "webp")
    assert key.startswith("restaurants/")
    assert key.endswith(".webp")
    assert key.count("/") == 3
