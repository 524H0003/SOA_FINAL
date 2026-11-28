"""RestaurantUpdateRequest schema."""

from pydantic import BaseModel, ConfigDict, Field


class RestaurantUpdateRequest(BaseModel):
    """Payload to partially update a restaurant brand."""

    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = Field(default=None)
    is_active: bool | None = Field(default=None)

    model_config = ConfigDict(extra="forbid")
