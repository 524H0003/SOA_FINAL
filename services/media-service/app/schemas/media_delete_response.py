"""Response schema for a deleted media object."""

from pydantic import BaseModel, ConfigDict


class MediaDeleteResponse(BaseModel):
    """Confirmation that an object key was removed from storage."""

    object_key: str
    deleted: bool = True

    model_config = ConfigDict(extra="forbid")
