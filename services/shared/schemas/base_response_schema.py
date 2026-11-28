"""Base response schema for service entities."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class BaseResponseSchema(BaseModel):
    """Base response schema carrying UUID identity and UTC timestamps."""

    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
