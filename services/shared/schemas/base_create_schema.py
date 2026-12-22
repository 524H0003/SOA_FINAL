"""Base create request schema rejecting unknown fields."""

from pydantic import BaseModel, ConfigDict


class BaseCreateSchema(BaseModel):
    """Base request schema for resource creation."""

    model_config = ConfigDict(extra="forbid")
