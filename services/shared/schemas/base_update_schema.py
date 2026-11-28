"""Base partial update request schema rejecting unknown fields."""

from pydantic import BaseModel, ConfigDict


class BaseUpdateSchema(BaseModel):
    """Base request schema for partial resource updates."""

    model_config = ConfigDict(extra="forbid")
