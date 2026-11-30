"""Response schema for a successfully uploaded media object."""

from pydantic import BaseModel, ConfigDict


class MediaUploadResponse(BaseModel):
    """Storage key and public delivery URL for an uploaded object."""

    object_key: str
    public_url: str
    content_type: str
    size_bytes: int

    model_config = ConfigDict(extra="forbid")
