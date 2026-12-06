"""Unit tests for storage client wiring, helper CLI, and runtime resources."""

from pathlib import Path

import pytest
from botocore.exceptions import ClientError

from app import helper
from app.core.auth_guard import get_user_auth_client
from app.core.dependencies import get_media_service
from app.core.runtime import get_engine, get_metadata
from app.core.s3_client import S3StorageClient
from app.models.media_entity_type import MediaEntityType
from tests.fake_storage import FakeStorage


class _FakeBotoClient:
    """Minimal boto3 S3 client double."""

    def __init__(self) -> None:
        """Initialize call records and stored objects."""
        self.put_calls: list[tuple[str, str, bytes, str]] = []
        self.delete_calls: list[tuple[str, str]] = []
        self.head_calls: list[tuple[str, str]] = []
        self.missing_key: str | None = None

    def put_object(self, Bucket: str, Key: str, Body: bytes, ContentType: str) -> None:
        """Record a put_object call."""
        self.put_calls.append((Bucket, Key, Body, ContentType))

    def delete_object(self, Bucket: str, Key: str) -> None:
        """Record a delete_object call."""
        self.delete_calls.append((Bucket, Key))

    def head_object(self, Bucket: str, Key: str) -> None:
        """Record a head_object call and simulate missing keys."""
        self.head_calls.append((Bucket, Key))
        if Key == self.missing_key:
            raise ClientError(
                {"Error": {"Code": "404", "Message": "Not Found"}},
                "HeadObject",
            )


@pytest.mark.unit
def test_s3_client_delegates_storage_operations(monkeypatch: pytest.MonkeyPatch) -> None:
    """The S3 wrapper delegates put, delete, and head operations."""
    fake = _FakeBotoClient()

    def fake_client(*args: object, **kwargs: object) -> object:
        return fake

    monkeypatch.setattr("app.core.s3_client.boto3.client", fake_client)
    client = S3StorageClient("http://minio:9000", "key", "secret", "us-east-1", "bucket")
    client.put_object("menu-items/a.png", b"bytes", "image/png")
    client.delete_object("menu-items/a.png")
    assert client.object_exists("menu-items/a.png") is True
    fake.missing_key = "menu-items/missing.png"
    assert client.object_exists("menu-items/missing.png") is False
    assert fake.put_calls == [("bucket", "menu-items/a.png", b"bytes", "image/png")]
    assert fake.delete_calls == [("bucket", "menu-items/a.png")]


@pytest.mark.unit
def test_get_media_service_builds_configured_service(monkeypatch: pytest.MonkeyPatch) -> None:
    """The dependency factory builds a service using configured storage settings."""
    storage = FakeStorage()

    def fake_storage_client(**kwargs: object) -> FakeStorage:
        assert kwargs["bucket"] == "restaurant-media"
        return storage

    monkeypatch.setattr("app.core.dependencies.S3StorageClient", fake_storage_client)
    service = get_media_service()
    assert service.storage is storage
    assert service.settings.MINIO_BUCKET == "restaurant-media"


@pytest.mark.unit
def test_runtime_resources_are_stable() -> None:
    """The no-database runtime resources return the same objects on every call."""
    assert get_engine() is get_engine()
    assert get_metadata() is get_metadata()
    assert list(get_metadata().tables) == []


@pytest.mark.unit
def test_get_user_auth_client_uses_configured_url() -> None:
    """The auth dependency factory targets the configured User Auth Service."""
    client = get_user_auth_client()
    assert client.base_url == "http://user-auth-service"


@pytest.mark.unit
def test_helper_uploads_local_image(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    capsys: pytest.CaptureFixture[str],
) -> None:
    """The helper CLI uploads a local image and prints its public URL."""
    storage = FakeStorage()

    def fake_storage_client(**kwargs: object) -> FakeStorage:
        return storage

    monkeypatch.setattr(helper, "S3StorageClient", fake_storage_client)
    image_path = tmp_path / "dish.png"
    image_path.write_bytes(b"image-bytes")
    result = helper.upload_local_file(image_path, MediaEntityType.MENU_ITEMS, "menu-items/a.png")
    assert storage.objects["menu-items/a.png"] == b"image-bytes"
    assert result.public_url.endswith("/menu-items/a.png")

    helper.main(["--file", str(image_path), "--object-key", "menu-items/b.png"])
    assert "menu-items/b.png" in capsys.readouterr().out


@pytest.mark.unit
def test_helper_rejects_unsupported_extension(tmp_path: Path) -> None:
    """The helper rejects files that are not supported images."""
    image_path = tmp_path / "dish.gif"
    image_path.write_bytes(b"image-bytes")
    with pytest.raises(ValueError, match="Unsupported media extension"):
        helper.upload_local_file(image_path, MediaEntityType.MENU_ITEMS)
