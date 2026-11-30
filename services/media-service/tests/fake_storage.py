"""In-memory object storage double for media-service tests."""

from typing import Self


class FakeStorage:
    """Minimal MediaStorageProtocol implementation backed by a dictionary."""

    def __init__(self) -> None:
        """Initialize an empty object registry."""
        self.objects: dict[str, bytes] = {}
        self.content_types: dict[str, str] = {}
        self.deleted: list[str] = []

    @classmethod
    def with_object(cls, object_key: str, body: bytes, content_type: str) -> Self:
        """Create a storage double containing one existing object."""
        storage = cls()
        storage.objects[object_key] = body
        storage.content_types[object_key] = content_type
        return storage

    def put_object(self, object_key: str, body: bytes, content_type: str) -> None:
        """Store an object in memory."""
        self.objects[object_key] = body
        self.content_types[object_key] = content_type

    def delete_object(self, object_key: str) -> None:
        """Remove an object from memory."""
        self.objects.pop(object_key, None)
        self.content_types.pop(object_key, None)
        self.deleted.append(object_key)

    def object_exists(self, object_key: str) -> bool:
        """Return True when the object is registered."""
        return object_key in self.objects
