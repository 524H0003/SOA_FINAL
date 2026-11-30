"""RestaurantCreateRequest schema."""

from pydantic import BaseModel, ConfigDict, Field


class RestaurantCreateRequest(BaseModel):
    """Payload to create a new restaurant brand."""

    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(default=None)
    image_key: str | None = Field(default=None)
    image_url: str | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
