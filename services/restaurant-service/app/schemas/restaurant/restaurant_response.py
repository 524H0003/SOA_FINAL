"""RestaurantResponse schema."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RestaurantResponse(BaseModel):
    """Serialized restaurant record."""

    id: str
    name: str
    description: str | None = None
    image_url: str | None = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
