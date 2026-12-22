"""Helpers for resolving stored media keys and building public delivery URLs."""

from urllib.parse import urlsplit

_HTTP_SCHEMES: frozenset[str] = frozenset({"http", "https"})


def resolve_image_key(image_key: str | None, image_url: str | None) -> str | None:
    """Return the preferred stored media key from request fields."""
    if image_key is not None:
        return image_key
    return image_url


def format_media_url(image_key: str | None, media_base_url: str, bucket: str) -> str | None:
    """Convert a stored object key into a public Imgproxy delivery URL."""
    if image_key is None or not image_key.strip():
        return None
    parts = urlsplit(image_key)
    if parts.scheme in _HTTP_SCHEMES and parts.netloc:
        return image_key
    base = media_base_url.rstrip("/")
    return f"{base}/insecure/plain/s3://{bucket}/{image_key.lstrip('/')}"
