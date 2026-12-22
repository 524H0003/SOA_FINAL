"""Storage contract used by the media service."""

from typing import Protocol


class MediaStorageProtocol(Protocol):
    """Object storage operations required by the media domain service."""

    def put_object(self, object_key: str, body: bytes, content_type: str) -> None:
        """Persist an object with its content type."""
        ...

    def delete_object(self, object_key: str) -> None:
        """Remove an object by key."""
        ...

    def object_exists(self, object_key: str) -> bool:
        """Return True when the object exists."""
        ...
